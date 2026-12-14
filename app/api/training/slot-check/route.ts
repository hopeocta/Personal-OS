import { NextRequest, NextResponse } from 'next/server'
import { berlinDateKey } from '@/lib/berlinDate'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { istKrafttag } from '@/lib/trainingCalendar'
import Anthropic from '@anthropic-ai/sdk'

export const runtime = 'nodejs'
export const maxDuration = 30

const client = new Anthropic()

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const date: string | undefined = body?.date
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Datum fehlt (YYYY-MM-DD)' }, { status: 400 })
  }

  const heute = berlinDateKey()
  const gestern = addDays(heute, -1)
  const dayBefore = addDays(date, -1)
  const dayAfter = addDays(date, 1)

  const [training, battery, sleep, plan, recent, person] = await Promise.all([
    supabaseAdmin.from('garmin_training').select('date, acwr').eq('user_id', 'me')
      .gte('date', addDays(heute, -3)).not('acwr', 'is', null).order('date', { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin.from('garmin_body_battery').select('date, morning_score').eq('user_id', 'me')
      .gte('date', gestern).not('morning_score', 'is', null).order('date', { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin.from('garmin_sleep').select('date, sleep_score, hrv_nightly, hrv_baseline_low').eq('user_id', 'me')
      .gte('date', gestern).not('sleep_score', 'is', null).order('date', { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin.from('training_plan_sessions').select('date, sport, title, duration_min, hf_zone, intensity_kind, is_optional').eq('user_id', 'me')
      .in('date', [dayBefore, date, dayAfter]).order('date'),
    supabaseAdmin.from('garmin_activities').select('date, type, duration_min, avg_hr, distance_km').eq('user_id', 'me')
      .gte('date', addDays(heute, -14)).order('date', { ascending: false }).limit(12),
    supabaseAdmin.from('persons').select('lthr_run, lthr_bike, ftp_w, sick_since').eq('id', 'me').maybeSingle(),
  ])
  const fehler = [training, battery, sleep, plan, recent, person].find((r) => r.error)?.error
  if (fehler) {
    console.error('[slot-check] Daten:', fehler)
    return NextResponse.json({ error: 'Deine Trainingsdaten konnten nicht geladen werden' }, { status: 500 })
  }

  const sessions = plan.data ?? []
  if (sessions.some((x) => x.date === date)) {
    return NextResponse.json({ machbar: false, ampel: 'grau', einheit: null, begruendung: 'An diesem Tag ist bereits eine Einheit geplant.' })
  }

  // Die Ampel folgt festen Regeln, Claude schlägt nur die passende Einheit vor.
  const acwr = training.data ? Number(training.data.acwr) : null
  const gruende: string[] = []
  const erholungZaehlt = date <= addDays(heute, 1)
  const sl = sleep.data, bb = battery.data?.morning_score ?? null
  const schlecht: string[] = []
  if (erholungZaehlt) {
    if (sl?.hrv_nightly != null && sl.hrv_baseline_low != null && sl.hrv_nightly < sl.hrv_baseline_low) schlecht.push(`HRV ${sl.hrv_nightly} ms, normal sind bei dir mindestens ${sl.hrv_baseline_low}`)
    if (sl?.sleep_score != null && sl.sleep_score < 60) schlecht.push(`Schlafwert nur ${sl.sleep_score}`)
    if (bb !== null && bb < 40) schlecht.push(`Body Battery morgens nur ${bb}`)
  }
  const wenig = acwr !== null && acwr < 0.8
  const krank = !!person.data?.sick_since
  const kraft = istKrafttag(date)
  // ACWR misst vor allem Ausdauer. Am Krafttag streicht ein hoher Wert deshalb nur das Cardio.
  const ampel = krank || (!kraft && acwr !== null && acwr > 1.5) ? 'rot' : schlecht.length || (acwr !== null && acwr > 1.3) ? 'gelb' : 'grün'

  if (krank) gruende.push('Du bist als krank eingetragen. Erst gesund werden.')
  else if (acwr === null) gruende.push('Für deine Belastung gibt es keine frischen Garmin-Werte.')
  else if (acwr > 1.5) gruende.push('Du hast zuletzt deutlich mehr trainiert als gewohnt, das erhöht das Verletzungsrisiko.')
  else if (acwr > 1.3) gruende.push('Du hast zuletzt etwas mehr trainiert als gewohnt.')
  else if (wenig) gruende.push('Du hast zuletzt deutlich weniger trainiert als gewohnt. Training ist also sinnvoll, steigere dich aber langsam.')
  else gruende.push('Deine Belastung liegt im normalen Bereich.')
  if (schlecht.length) gruende.push(`Deine Erholung ist gerade schwach (${schlecht.join(', ')}), deshalb ${kraft ? 'leichter als sonst' : 'nur kurz und locker'}.`)
  else if (!erholungZaehlt) gruende.push('Schlaf und HRV zählen erst kurz vorher, prüf am Tag selbst nochmal.')
  else if (!sl && bb === null) gruende.push('Frische Schlafdaten fehlen.')
  const begruendung = gruende.join(' ')
  if (ampel === 'rot') return NextResponse.json({ machbar: false, ampel, einheit: null, begruendung })

  if (kraft) {
    const ohneCardio = acwr !== null && acwr > 1.3
    const leicht = schlecht.length > 0
    const cardio = ohneCardio ? 0 : leicht ? 15 : 25
    const zone = leicht ? 'Z1' : 'Z1-Z2'
    return NextResponse.json({
      machbar: true, ampel, begruendung,
      einheit: {
        sport: 'strength', intensitaet: leicht ? 'leichter' : 'normal', dauer_min: (leicht ? 45 : 60) + cardio,
        zone: cardio ? `Cardio ${zone}` : 'ohne Cardio', titel: cardio ? 'Kraft und leichtes Cardio' : 'Krafttraining',
        beschreibung: [
          leicht
            ? 'Etwa 45 Minuten Kraft: deine üblichen Übungen mit 10 bis 20 % weniger Gewicht oder einem Satz weniger. Hör auf, solange noch 3 Wiederholungen gehen würden, keine Bestwerte.'
            : 'Etwa 60 Minuten Kraft wie gewohnt. Schaffst du alle Wiederholungen sauber, steigere das Gewicht ein kleines Stück.',
          cardio
            ? `Danach ${cardio} Minuten ganz locker aufs Rad oder den Crosstrainer, so dass du dich noch unterhalten kannst.`
            : 'Cardio lässt du weg, davon hattest du zuletzt genug.',
        ].join(' '),
      },
    })
  }

  const geplant = (tag: string) => [...(istKrafttag(tag) ? ['Krafttraining (fester Krafttag)'] : []), ...sessions.filter((x) => x.date === tag)
    .map((x) => [x.title, x.duration_min && `${x.duration_min} min`, x.hf_zone, x.intensity_kind, x.is_optional && 'optional'].filter(Boolean).join(', '))].join('; ') || 'nichts geplant'
  const zuletzt = (recent.data ?? [])
    .map((a) => [a.date, a.type, a.duration_min && `${Math.round(a.duration_min)} min`, a.avg_hr && `Puls ${a.avg_hr}`, a.distance_km && `${Number(a.distance_km).toFixed(1)} km`].filter(Boolean).join(' ')).join('\n') || 'keine'
  const p = person.data

  const prompt = `Du bist Triathlon-Coach und schlägst genau eine Einheit für den ${date} vor. Heute ist der ${heute}.
Dass trainiert wird, ist schon entschieden. Stelle das nicht infrage.

LAGE: ${begruendung}
RAHMEN: ${ampel === 'gelb' ? 'Locker, höchstens 40 Minuten, Z1 bis Z2.' : wenig ? 'Locker bis moderat, 30 bis 60 Minuten, keine Intervalle.' : 'Locker bis moderat, höchstens 75 Minuten.'}
TAG DAVOR (${dayBefore}): ${geplant(dayBefore)}
TAG DANACH (${dayAfter}): ${geplant(dayAfter)}
LETZTE 14 TAGE:
${zuletzt}
Schwellenpuls Laufen ${p?.lthr_run ?? 'unbekannt'}, Rad ${p?.lthr_bike ?? 'unbekannt'}, FTP ${p?.ftp_w ?? 'unbekannt'} W.

Wähle eine Sportart, die zuletzt zu kurz kam und zu den Nachbartagen passt. Nur lockere Grundlage oder Technik, kein Krafttraining: das macht der Nutzer fest dienstags und samstags. Duze, schreibe einfaches Deutsch ohne Fachkürzel.
Antworte NUR als JSON:
{"sport": "swim" | "bike" | "run", "intensitaet": "locker" | "moderat", "dauer_min": Zahl, "zone": "Z1" | "Z1-Z2" | "Z2", "titel": "kurzer Titel", "beschreibung": "2 Sätze: was genau tun und warum es passt"}`

  try {
    const msg = await client.messages.create({ model: 'claude-haiku-4-5-20251001', max_tokens: 512, messages: [{ role: 'user', content: prompt }] })
    const raw = msg.content[0]?.type === 'text' ? msg.content[0].text : ''
    const einheit = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1))
    if (!einheit.titel || !einheit.sport || !Number(einheit.dauer_min)) throw new Error('Einheit unvollständig')
    const dauer = Math.min(Number(einheit.dauer_min), ampel === 'gelb' ? 40 : wenig ? 60 : 75)
    return NextResponse.json({
      machbar: true, ampel, begruendung,
      einheit: { ...einheit, dauer_min: dauer, zone: String(einheit.zone ?? 'Z1-Z2'), intensitaet: ampel === 'gelb' ? 'locker' : String(einheit.intensitaet ?? 'locker') },
    })
  } catch (e) {
    console.error('[slot-check] Claude/parse error:', e)
    return NextResponse.json({ error: 'Analyse fehlgeschlagen' }, { status: 500 })
  }
}
