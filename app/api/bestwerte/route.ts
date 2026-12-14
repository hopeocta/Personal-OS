import { NextRequest, NextResponse } from 'next/server'
import { istId } from '@/lib/hobbys'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { BESTWERT_EINHEITEN, type Bestwert, type KraftDaten } from '@/lib/types'

async function alle(): Promise<KraftDaten> {
  const [w, t] = await Promise.all([
    supabaseAdmin.from('bestwerte').select('id, uebung, wert, einheit, wdh, datum').eq('user_id', 'me').order('datum', { ascending: false }),
    supabaseAdmin.from('garmin_activities').select('date, duration_min, avg_hr').eq('user_id', 'me').eq('type', 'strength_training').order('date', { ascending: false }).limit(1000),
  ])
  const fehler = w.error ?? t.error
  if (fehler) throw new Error(fehler.message)
  return {
    werte: (w.data ?? []).map((b) => ({ ...b, wert: Number(b.wert) })) as Bestwert[],
    // Die Zuordnung läuft über das Datum, so passt sie auch, wenn Garmin erst später liefert.
    trainings: (t.data ?? []).map((a) => ({ tag: a.date, min: a.duration_min, puls: a.avg_hr })),
  }
}

const fehlerAntwort = (wo: string, err: unknown, text: string) => {
  console.error(`[bestwerte] ${wo} error:`, err)
  return NextResponse.json({ error: text }, { status: 500 })
}

export async function GET() {
  try {
    return NextResponse.json(await alle())
  } catch (err) {
    return fehlerAntwort('GET', err, 'Kraftwerte konnten nicht geladen werden')
  }
}

/** Speichert alle ausgefüllten Übungen eines Tages. */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { datum?: unknown; eintraege?: unknown } | null
  const falsch = (error: string) => NextResponse.json({ error }, { status: 400 })
  const datum = String(body?.datum ?? '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || Number.isNaN(Date.parse(datum))) return falsch('Datum ist ungültig')
  if (!Array.isArray(body?.eintraege) || !body.eintraege.length || body.eintraege.length > 50) return falsch('Trag mindestens eine Übung ein')
  try {
    const da = new Map((await alle()).werte.map((x) => [x.uebung.toLowerCase(), x]))
    const zeilen = new Map<string, Omit<Bestwert, 'id'>>()
    for (const e of body.eintraege as Record<string, unknown>[]) {
      const name = typeof e?.uebung === 'string' ? e.uebung.trim().slice(0, 80) : ''
      const wert = Number(String(e?.wert ?? '').trim().replace(',', '.'))
      const wdh = e?.wdh ? Number(e.wdh) : null
      const einheit = BESTWERT_EINHEITEN.find((x) => x === e?.einheit)
      if (!name) return falsch('Übung fehlt')
      if (!(wert > 0 && wert < 10000)) return falsch(`${name}: Das Gewicht fehlt oder ist keine Zahl`)
      if (wdh !== null && (!Number.isInteger(wdh) || wdh < 1 || wdh > 200)) return falsch(`${name}: Wiederholungen von 1 bis 200`)
      if (!einheit) return falsch('Einheit ist ungültig')
      // Gleiche Übung in anderer Schreibweise landet im selben Verlauf und behält ihre Einheit.
      const alt = da.get(name.toLowerCase())
      zeilen.set(name.toLowerCase(), { uebung: alt?.uebung ?? name, einheit: alt?.einheit ?? einheit, wert, wdh, datum })
    }
    const { error } = await supabaseAdmin.from('bestwerte').upsert([...zeilen.values()].map((z) => ({ ...z, user_id: 'me' })), { onConflict: 'user_id,uebung,datum' })
    if (error) throw new Error(error.message)
    return NextResponse.json(await alle())
  } catch (err) {
    return fehlerAntwort('POST', err, 'Speichern hat nicht geklappt')
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id') ?? ''
  if (!istId(id)) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 })
  const { error } = await supabaseAdmin.from('bestwerte').delete().eq('id', id).eq('user_id', 'me')
  if (error) return fehlerAntwort('DELETE', error, 'Löschen hat nicht geklappt')
  return NextResponse.json({ ok: true })
}
