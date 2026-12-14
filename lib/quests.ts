import 'server-only'
import type { QuestSchritt } from '@/lib/types'

export const QUEST_SPALTEN = 'id, titel, notiz, schritte, ort_id, faellig, wichtig, erledigt_am'

const text = (wert: unknown, max: number) => (typeof wert === 'string' ? wert.trim().slice(0, max) : '')

/** Nur bekannte Felder übernehmen. */
export function pruefeQuest(body: unknown): { felder: Record<string, unknown>; fehler: string | null } {
  if (!body || typeof body !== 'object') return { felder: {}, fehler: 'Ungültige Eingabe' }
  const b = body as Record<string, unknown>
  const felder: Record<string, unknown> = {}

  if ('titel' in b) {
    felder.titel = text(b.titel, 200)
    if (!felder.titel) return { felder, fehler: 'Titel fehlt' }
  }
  if ('notiz' in b) felder.notiz = text(b.notiz, 5000) || null
  if ('faellig' in b) {
    const tag = text(b.faellig, 10)
    if (tag && (!/^\d{4}-\d{2}-\d{2}$/.test(tag) || Number.isNaN(Date.parse(tag)))) return { felder, fehler: 'Datum ist ungültig' }
    felder.faellig = tag || null
  }
  if ('wichtig' in b) felder.wichtig = b.wichtig === true
  if ('ort_id' in b) felder.ort_id = text(b.ort_id, 40) || null
  if ('erledigt' in b) felder.erledigt_am = b.erledigt === true ? new Date().toISOString() : null
  if ('schritte' in b) {
    if (!Array.isArray(b.schritte) || b.schritte.length > 50) return { felder, fehler: 'Höchstens 50 Schritte' }
    const schritte: QuestSchritt[] = []
    for (const s of b.schritte as Record<string, unknown>[]) {
      const inhalt = text(s?.text, 300)
      if (!inhalt) continue
      const url = text(s.url, 500)
      schritte.push({ text: inhalt, erledigt: s.erledigt === true, url: /^https?:\/\//i.test(url) ? url : null })
    }
    felder.schritte = schritte
  }
  return { felder, fehler: null }
}
