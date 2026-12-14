import 'server-only'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { berlinDateKey } from '@/lib/berlinDate'
import type { GarminActivity, SportArt, SportDaten, SportErfolg, SportFaehigkeit, TriathlonRace, Wochenquest } from '@/lib/types'

type Aktivitaet = Pick<GarminActivity, 'activity_id' | 'date' | 'type' | 'name' | 'duration_min' | 'distance_km'> & { avg_power: number | null; avg_hr: number | null }
type Rennen = Pick<TriathlonRace, 'date' | 'garmin_activity_id' | 'swim_distance_km' | 'swim_duration_min' | 'bike_distance_km' | 'bike_duration_min' | 'run_distance_km' | 'run_duration_min'>
/** Ein Teil einer Aktivität in genau einer Sportart. Ein Triathlon liefert drei davon. */
type Teil = { tag: string; art: SportArt; min: number; km: number }

export function artVon(typ: string | null): SportArt | null {
  const t = typ ?? ''
  if (t.includes('swim')) return 'schwimmen'
  if (t.includes('cycl') || t.includes('bik')) return 'rad'
  if (t.includes('run')) return 'laufen'
  if (t.includes('strength')) return 'kraft'
  return null
}

/** Alle Aktivitäten, älteste zuerst. Seitenweise, weil Supabase höchstens 1000 Zeilen auf einmal liefert. */
export async function alleAktivitaeten(): Promise<Aktivitaet[]> {
  const alle: Aktivitaet[] = []
  for (let von = 0; ; von += 1000) {
    const { data, error } = await supabaseAdmin
      .from('garmin_activities')
      .select('activity_id, date, type, name, duration_min, distance_km, avg_power, avg_hr')
      .eq('user_id', 'me').order('date').order('id').range(von, von + 999)
    if (error) throw new Error(error.message)
    alle.push(...data)
    if (data.length < 1000) return alle
  }
}

function zerlege(aktivitaeten: Aktivitaet[], rennen: Rennen[]): Teil[] {
  const splits = new Map(rennen.map((r) => [Number(r.garmin_activity_id), r]))
  return aktivitaeten.flatMap((a): Teil[] => {
    const r = splits.get(Number(a.activity_id))
    if (r) {
      return [
        { tag: a.date, art: 'schwimmen', min: Number(r.swim_duration_min ?? 0), km: Number(r.swim_distance_km ?? 0) },
        { tag: a.date, art: 'rad', min: Number(r.bike_duration_min ?? 0), km: Number(r.bike_distance_km ?? 0) },
        { tag: a.date, art: 'laufen', min: Number(r.run_duration_min ?? 0), km: Number(r.run_distance_km ?? 0) },
      ]
    }
    const art = artVon(a.type)
    return art ? [{ tag: a.date, art, min: a.duration_min ?? 0, km: Number(a.distance_km ?? 0) }] : []
  })
}

/** Minuten bis zum Beginn eines Levels: Level 2 nach 1 h, Level 10 nach 45 h, Level 20 nach 190 h. */
const abLevel = (n: number) => 30 * n * (n - 1)

const FAEHIGKEITEN: { art: SportArt; name: string }[] = [
  { art: 'schwimmen', name: 'Schwimmen' }, { art: 'rad', name: 'Radfahren' }, { art: 'laufen', name: 'Laufen' }, { art: 'kraft', name: 'Kraft' },
]

function faehigkeiten(teile: Teil[]): SportFaehigkeit[] {
  return FAEHIGKEITEN.map(({ art, name }) => {
    const meine = teile.filter((t) => t.art === art)
    const min = Math.round(meine.reduce((s, t) => s + t.min, 0))
    let level = 1
    while (abLevel(level + 1) <= min) level++
    const [von, bis] = [abLevel(level), abLevel(level + 1)]
    return { art, name, level, anteil: (min - von) / (bis - von), fehltMin: bis - min, zuletzt: meine.at(-1)?.tag ?? null }
  })
}

/** Erfolge entstehen nur aus den Daten. Nichts davon geht wieder verloren. */
function erfolge(teile: Teil[], rennen: Rennen[]): SportErfolg[] {
  const von = (art: SportArt) => teile.filter((t) => t.art === art)
  const km = (n: number) => n.toLocaleString('de-DE')
  const summe = (l: Teil[]) => l.map((t) => ({ tag: t.tag, wert: t.km }))
  const reihen: { id: string; werte: { tag: string; wert: number }[]; addieren: boolean; stufen: number[]; titel: (n: number) => string }[] = [
    { id: 'schwimmen', werte: summe(von('schwimmen')), addieren: true, stufen: [10, 25, 50, 100, 200], titel: (n) => `${km(n)} km geschwommen` },
    { id: 'rad', werte: summe(von('rad')), addieren: true, stufen: [500, 1000, 2500, 5000, 10000, 20000], titel: (n) => `${km(n)} km geradelt` },
    { id: 'laufen', werte: summe(von('laufen')), addieren: true, stufen: [100, 250, 500, 1000, 2000], titel: (n) => `${km(n)} km gelaufen` },
    { id: 'kraft', werte: von('kraft').map((t) => ({ tag: t.tag, wert: 1 })), addieren: true, stufen: [10, 50, 100, 200, 400], titel: (n) => `${n} Krafteinheiten` },
    { id: 'triathlon', werte: rennen.map((r) => ({ tag: r.date, wert: 1 })), addieren: true, stufen: [1, 3, 5, 10], titel: (n) => (n === 1 ? 'Erster Triathlon' : `${n} Triathlons`) },
    { id: 'fahrt', werte: summe(von('rad')), addieren: false, stufen: [50, 100, 150, 200], titel: (n) => `${n} km auf einer Fahrt` },
    { id: 'lauf', werte: summe(von('laufen')), addieren: false, stufen: [10, 21, 42], titel: (n) => (n === 21 ? 'Halbmarathon-Distanz' : n === 42 ? 'Marathon-Distanz' : `${n} km am Stück gelaufen`) },
    { id: 'schwimm', werte: summe(von('schwimmen')), addieren: false, stufen: [1, 2, 3.8], titel: (n) => `${km(n)} km am Stück geschwommen` },
  ]
  return reihen.flatMap((r) => {
    let stand = 0
    let offen = 0
    const liste: SportErfolg[] = []
    for (const w of [...r.werte].sort((a, b) => a.tag.localeCompare(b.tag))) {
      stand = r.addieren ? stand + w.wert : Math.max(stand, w.wert)
      // Gerundet, weil 0,1 + 0,2 sonst knapp unter der Schwelle bleibt.
      while (offen < r.stufen.length && Math.round(stand * 100) / 100 >= r.stufen[offen]) {
        liste.push({ id: `${r.id}-${r.stufen[offen]}`, titel: r.titel(r.stufen[offen]), am: w.tag, anteil: 1 })
        offen++
      }
    }
    if (offen < r.stufen.length) {
      liste.push({ id: `${r.id}-${r.stufen[offen]}`, titel: r.titel(r.stufen[offen]), am: null, anteil: stand / r.stufen[offen] })
    }
    return liste
  })
}

function plusTage(tag: string, n: number): string {
  const d = new Date(`${tag}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Ziele folgen dem Schnitt der letzten vier vollen Wochen, damit das Spiel nicht zu Übertraining treibt. */
function wochenquests(teile: Teil[], heute: string): Wochenquest[] {
  const montag = plusTage(heute, -((new Date(`${heute}T12:00:00Z`).getUTCDay() + 6) % 7))
  const vorher = plusTage(montag, -28)
  const jetzt = teile.filter((t) => t.tag >= montag)
  const alt = teile.filter((t) => t.tag >= vorher && t.tag < montag)
  const ausdauer = (l: Teil[]) => l.filter((t) => t.art !== 'kraft').length
  const minuten = (l: Teil[]) => Math.round(l.reduce((s, t) => s + t.min, 0))
  const grenze = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
  return [
    { titel: 'Krafttraining', einheit: 'Einheiten', stand: jetzt.length - ausdauer(jetzt), ziel: 2 },
    { titel: 'Schwimmen, Rad oder Laufen', einheit: 'Einheiten', stand: ausdauer(jetzt), ziel: grenze(Math.round(ausdauer(alt) / 4), 2, 6) },
    { titel: 'Trainingszeit', einheit: 'Minuten', stand: minuten(jetzt), ziel: grenze(Math.ceil(minuten(alt) / 4 / 30) * 30, 90, 600) },
  ]
}

async function ruhe(heute: string): Promise<string | null> {
  const gestern = plusTage(heute, -1)
  const [s, t] = await Promise.all([
    supabaseAdmin.from('garmin_sleep').select('sleep_score, hrv_nightly, hrv_baseline_low')
      .eq('user_id', 'me').gte('date', gestern).not('sleep_score', 'is', null).order('date', { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin.from('garmin_training').select('acwr')
      .eq('user_id', 'me').gte('date', gestern).not('acwr', 'is', null).order('date', { ascending: false }).limit(1).maybeSingle(),
  ])
  const fehler = s.error ?? t.error
  if (fehler) throw new Error(fehler.message)
  const hrv = s.data?.hrv_nightly ?? null
  const normal = s.data?.hrv_baseline_low ?? null
  if (hrv !== null && normal !== null && hrv < normal) return `Deine HRV liegt bei ${hrv} ms, normal sind bei dir mindestens ${normal}.`
  if (s.data?.sleep_score != null && s.data.sleep_score < 60) return `Dein Schlafwert liegt nur bei ${s.data.sleep_score}.`
  if (t.data?.acwr != null && Number(t.data.acwr) > 1.5) return 'Du hast zuletzt deutlich mehr trainiert als gewohnt.'
  return null
}

export async function ladeSport(): Promise<SportDaten> {
  const heute = berlinDateKey()
  const [aktivitaeten, rennen, plan, grund] = await Promise.all([
    alleAktivitaeten(),
    supabaseAdmin.from('triathlon_races')
      .select('date, garmin_activity_id, swim_distance_km, swim_duration_min, bike_distance_km, bike_duration_min, run_distance_km, run_duration_min')
      .eq('user_id', 'me').order('date'),
    supabaseAdmin.from('training_plan_sessions').select('id, date, title, duration_min')
      .eq('user_id', 'me').neq('sport', 'rest').gte('date', heute).lte('date', plusTage(heute, 7)).order('date').order('sort_order'),
    ruhe(heute),
  ])
  const fehler = rennen.error ?? plan.error
  if (fehler) throw new Error(fehler.message)
  const teile = zerlege(aktivitaeten, rennen.data ?? [])
  return {
    faehigkeiten: faehigkeiten(teile),
    erfolge: erfolge(teile, rennen.data ?? []),
    wochenquests: wochenquests(teile, heute),
    ruhe: grund,
    rad: aktivitaeten.flatMap((a) => (a.type === 'indoor_cycling' && a.avg_power && a.avg_hr && (a.duration_min ?? 0) >= 20
      ? [{ tag: a.date, min: a.duration_min ?? 0, watt: a.avg_power, puls: a.avg_hr }] : [])),
    geplant: plan.data ?? [],
    // Mindestens acht, in vollen Wochen alle der letzten sieben Tage.
    letzte: aktivitaeten.filter((a, i) => i >= aktivitaeten.length - 8 || a.date > plusTage(heute, -7)).reverse().map((a) => ({
      id: Number(a.activity_id), tag: a.date, typ: a.type, name: a.name, min: a.duration_min, km: a.distance_km === null ? null : Number(a.distance_km),
    })),
  }
}
