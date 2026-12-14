import 'server-only'

export const PROJEKT_SPALTEN = 'id, hobby, titel, phase, naechster_schritt, notiz, link, bpm, tonart, ort_id, woche, geparkt, fertig_am'
export const REZEPT_SPALTEN = 'id, titel, zutaten, zubereitung, portionen, link, bewertung, gekocht, gekocht_am, geplant_am'

type Geprueft = { felder: Record<string, unknown>; fehler: string | null }
const text = (wert: unknown, max: number) => (typeof wert === 'string' ? wert.trim().slice(0, max) : '')
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
export const istId = (s: string) => UUID.test(s)

/** Gemeinsame Prüfung: nur bekannte Felder, leere Texte werden zu null. */
function pruefe(body: unknown, texte: Record<string, number>, zahlen: Record<string, [number, number]>, tage: string[]): Geprueft {
  if (!body || typeof body !== 'object') return { felder: {}, fehler: 'Ungültige Eingabe' }
  const b = body as Record<string, unknown>
  const felder: Record<string, unknown> = {}
  if ('titel' in b) {
    felder.titel = text(b.titel, 200)
    if (!felder.titel) return { felder, fehler: 'Titel fehlt' }
  }
  for (const [key, max] of Object.entries(texte)) if (key in b) felder[key] = text(b[key], max) || null
  for (const [key, [min, max]] of Object.entries(zahlen)) {
    if (!(key in b)) continue
    const n = b[key] === '' || b[key] === null ? null : Number(b[key])
    if (n !== null && (!Number.isInteger(n) || n < min || n > max)) return { felder, fehler: `Nur ganze Zahlen von ${min} bis ${max}` }
    felder[key] = n
  }
  for (const key of tage) {
    if (!(key in b)) continue
    const tag = text(b[key], 10)
    if (tag && (!/^\d{4}-\d{2}-\d{2}$/.test(tag) || Number.isNaN(Date.parse(tag)))) return { felder, fehler: 'Datum ist ungültig' }
    felder[key] = tag || null
  }
  if (felder.link && !/^https?:\/\//i.test(String(felder.link))) return { felder, fehler: 'Der Link muss mit https:// beginnen' }
  return { felder, fehler: null }
}

export function pruefeProjekt(body: unknown): Geprueft {
  const { felder, fehler } = pruefe(body, { naechster_schritt: 300, notiz: 10000, link: 1000, tonart: 20 }, { bpm: [20, 300], phase: [0, 4] }, ['woche'])
  if (fehler) return { felder, fehler }
  const b = body as Record<string, unknown>
  if ('hobby' in b) {
    if (!['musik', 'foto', 'sonstiges'].includes(String(b.hobby))) return { felder, fehler: 'Unbekanntes Hobby' }
    felder.hobby = b.hobby
  }
  if ('geparkt' in b) felder.geparkt = b.geparkt === true
  if ('ort_id' in b) felder.ort_id = istId(text(b.ort_id, 40)) ? text(b.ort_id, 40) : null
  if ('phase' in felder) {
    if (felder.phase === null) return { felder, fehler: 'Phase fehlt' }
    felder.fertig_am = felder.phase === 4 ? new Date().toISOString() : null
  }
  felder.updated_at = new Date().toISOString()
  return { felder, fehler: null }
}

export function pruefeRezept(body: unknown): Geprueft {
  const { felder, fehler } = pruefe(body, { zubereitung: 10000, link: 1000 }, { portionen: [1, 50], bewertung: [1, 5], gekocht: [0, 10000] }, ['gekocht_am', 'geplant_am'])
  if (fehler) return { felder, fehler }
  const b = body as Record<string, unknown>
  if ('zutaten' in b) {
    if (!Array.isArray(b.zutaten) || b.zutaten.length > 80) return { felder, fehler: 'Höchstens 80 Zutaten' }
    felder.zutaten = b.zutaten.map((z) => text(z, 120)).filter(Boolean)
  }
  return { felder, fehler: null }
}
