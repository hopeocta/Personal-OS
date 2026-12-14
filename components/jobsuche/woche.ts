import type { JobOrt, Termin, TerminEingabe } from '@/lib/types'

/** Entwurf im Termin-Fenster. `id` fehlt bei neuen Terminen, `serie` heißt: die Änderung gilt für alle. */
export type TerminEntwurf = TerminEingabe & { id?: string; serieId?: string | null; serie?: boolean }

/** Was an einem Ort ansteht, für Beschriftung und Größe des Punkts. */
export type OrtTermine = { zeilen: string[]; wichtig: boolean; bald: boolean }

const mittag = (tag: string) => new Date(`${tag}T12:00:00`)
export const wochentag = (tag: string) => mittag(tag).toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '')
export const langerTag = (tag: string) => mittag(tag).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

export function naechsteTage(heute: string, n = 7): string[] {
  const start = mittag(heute)
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
}

export const amTag = (termine: Termin[], tag: string) => termine.filter((t) => t.tag <= tag && t.bisTag >= tag)

/** Noch höchstens zwei Tage bis zum Termin (heute, morgen, übermorgen) und nicht schon vorbei. */
export const istBald = (t: Termin, tage: string[], jetzt: string) =>
  tage.length > 2 && t.tag <= tage[2] && !(t.bisTag === tage[0] && (t.bis ?? t.von ?? '24:00') < jetzt)

/** Beschriftung auf der Karte, z. B. „Di 15.12. 18:00 Gym“. */
export function mitDatum(t: Termin, heute: string): string {
  const datum = (tag: string) => `${wochentag(tag)} ${tag.slice(8)}.${tag.slice(5, 7)}.`
  const wann = t.tag < heute ? `Bis ${datum(t.bisTag)}` : `${t.tag === heute ? 'Heute' : datum(t.tag)}${t.von ? ` ${t.von}` : ''}`
  return `${wann} ${t.titel}`
}

/** Gespeicherten Ort zu einem Termin finden: über die Verknüpfung, sonst über Name oder Adresse im Ortstext. */
export function ortVon(t: Pick<Termin, 'ort' | 'ortId'>, orte: JobOrt[]): JobOrt | null {
  const fest = t.ortId ? orte.find((o) => o.id === t.ortId) : undefined
  if (fest) return fest
  const text = t.ort?.trim().toLowerCase()
  if (!text) return null
  const passt = (s: string | null) => !!s && s.trim().length > 3 && text.includes(s.trim().toLowerCase())
  return orte.find((o) => passt(o.adresse)) ?? orte.find((o) => passt(o.name)) ?? null
}

/** Uhrzeit minus Minuten, über Mitternacht hinweg. */
export function zeitMinus(zeit: string, minuten: number): string {
  const [h, m] = zeit.split(':').map(Number)
  const t = (((h * 60 + m - minuten) % 1440) + 1440) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

export const neuerTermin = (tag: string, ort: JobOrt | null = null): TerminEntwurf => ({
  titel: '', tag, von: '09:00', bis: '10:00', ort: null, ortId: ort?.id ?? null,
  wichtig: false, notiz: null, wiederholung: '', serieBis: null,
})

export const ausTermin = (t: Termin, ort: JobOrt | null): TerminEntwurf => ({
  id: t.id, serieId: t.serieId, serie: false, titel: t.titel, tag: t.tag, von: t.von, bis: t.bis, ort: t.ort,
  ortId: ort?.id ?? null, wichtig: t.wichtig, notiz: t.notiz, wiederholung: '', serieBis: null,
})
