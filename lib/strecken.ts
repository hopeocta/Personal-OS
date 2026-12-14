import 'server-only'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { getGarminClient } from '@/lib/garminClient'
import { alleAktivitaeten, artVon } from '@/lib/sport'
import type { SportStrecke, StreckenAntwort } from '@/lib/types'

type Punkt = [number, number]

/** Nur was draußen stattfindet, kann eine Strecke haben. */
function draussen(typ: string | null): boolean {
  const t = typ ?? ''
  if (/indoor|virtual|treadmill|lap_swimming/.test(t)) return false
  return artVon(t) === 'kraft' ? false : artVon(t) !== null || /walk|hik|multi/.test(t)
}

/** Douglas-Peucker: lässt Punkte weg, die weniger als rund 8 m von der Linie abweichen. */
export function vereinfache(punkte: Punkt[], meter = 8): Punkt[] {
  if (punkte.length < 3) return punkte
  const kx = 111_320 * Math.cos((punkte[0][1] * Math.PI) / 180)
  const p = punkte.map(([lng, lat]) => [lng * kx, lat * 110_540])
  const behalten = new Set([0, punkte.length - 1])
  const stapel: [number, number][] = [[0, punkte.length - 1]]
  for (let s = stapel.pop(); s; s = stapel.pop()) {
    const [a, b] = s
    const [dx, dy] = [p[b][0] - p[a][0], p[b][1] - p[a][1]]
    const laenge2 = dx * dx + dy * dy
    let weit = 0
    let wo = -1
    for (let i = a + 1; i < b; i++) {
      const f = laenge2 ? Math.max(0, Math.min(1, ((p[i][0] - p[a][0]) * dx + (p[i][1] - p[a][1]) * dy) / laenge2)) : 0
      const d = Math.hypot(p[i][0] - p[a][0] - f * dx, p[i][1] - p[a][1] - f * dy)
      if (d > weit) { weit = d; wo = i }
    }
    if (weit > meter) { behalten.add(wo); stapel.push([a, wo], [wo, b]) }
  }
  return punkte.filter((_, i) => behalten.has(i)).map(([lng, lat]) => [Math.round(lng * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5])
}

/** Gespeicherte Strecken, auf Wunsch nur zu bestimmten Aktivitäten (höchstens ein paar hundert). */
async function gespeicherte(nur?: number[]): Promise<Map<number, Punkt[] | null>> {
  const alle = new Map<number, Punkt[] | null>()
  if (nur && !nur.length) return alle
  for (let von = 0; ; von += 1000) {
    const anfrage = supabaseAdmin.from('garmin_strecken').select('activity_id, linie').eq('user_id', 'me')
    const { data, error } = await (nur ? anfrage.in('activity_id', nur) : anfrage).order('activity_id').range(von, von + 999)
    if (error) throw new Error(error.message)
    for (const z of data) alle.set(Number(z.activity_id), z.linie as Punkt[] | null)
    if (data.length < 1000) return alle
  }
}

export async function ladeStrecken(ab = ''): Promise<StreckenAntwort> {
  const aktivitaeten = (await alleAktivitaeten()).filter((a) => a.date >= ab)
  const da = await gespeicherte(ab ? aktivitaeten.flatMap((a) => (a.activity_id === null ? [] : [Number(a.activity_id)])) : undefined)
  const strecken: SportStrecke[] = []
  let fehlend = 0
  for (const a of aktivitaeten) {
    if (a.activity_id === null || !draussen(a.type)) continue
    const linie = da.get(Number(a.activity_id))
    if (linie === undefined) fehlend++
    else if (linie) strecken.push({ id: Number(a.activity_id), tag: a.date, art: artVon(a.type), linie })
  }
  return { strecken, fehlend }
}

/** Holt bis zu `max` fehlende Strecken bei Garmin, neueste zuerst. */
export async function holeFehlendeStrecken(max: number): Promise<{ geholt: number; fehlend: number; fehler: number }> {
  const [aktivitaeten, da] = await Promise.all([alleAktivitaeten(), gespeicherte()])
  const offen = aktivitaeten.flatMap((a) => (a.activity_id !== null && draussen(a.type) && !da.has(Number(a.activity_id)) ? [Number(a.activity_id)] : [])).reverse()
  if (!offen.length) return { geholt: 0, fehlend: 0, fehler: 0 }

  const client = await getGarminClient('me')
  let geholt = 0
  let fehler = 0
  // Nacheinander, Garmin sperrt bei zu vielen Anfragen auf einmal.
  for (const id of offen.slice(0, max)) {
    try {
      const d = await client.get<{ geoPolylineDTO?: { polyline?: { lat: number | null; lon: number | null }[] } } | null>(
        `https://connectapi.garmin.com/activity-service/activity/${id}/details?maxChartSize=100&maxPolylineSize=4000`,
      )
      if (!d || typeof d !== 'object') throw new Error('leere Antwort')
      const punkte = (d.geoPolylineDTO?.polyline ?? []).flatMap((p): Punkt[] => (p.lat && p.lon ? [[p.lon, p.lat]] : []))
      const linie = punkte.length > 1 ? vereinfache(punkte) : null
      const { error } = await supabaseAdmin.from('garmin_strecken').upsert({ activity_id: id, user_id: 'me', linie })
      if (error) throw new Error(error.message)
      geholt++
    } catch (err) {
      fehler++
      console.error(`[strecken] ${id}:`, err instanceof Error ? err.message : err)
      if (fehler === 3 && !geholt) break // Garmin antwortet gerade nicht
    }
  }
  return { geholt, fehlend: offen.length - geholt, fehler }
}
