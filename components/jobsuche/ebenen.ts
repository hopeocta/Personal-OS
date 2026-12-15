import type { JobOrt, Termin } from '@/lib/types'
import type { IconName } from './icons'

// Ebenen der Handy-Karte, oben ein- und ausblendbar. Das Zuhause bleibt immer stehen.
export type Ebene = 'termine' | 'sport' | 'jobs' | 'freunde' | 'orte' | 'minijob'
export const EBENEN: { id: Ebene; titel: string; icon: IconName; farbe: string }[] = [
  { id: 'termine', titel: 'Termine', icon: 'kalender', farbe: '#ffffff' },
  { id: 'sport', titel: 'Sport', icon: 'hantel', farbe: '#b7c0fb' },
  { id: 'jobs', titel: 'Jobs', icon: 'zahn', farbe: '#8be3a0' },
  { id: 'freunde', titel: 'Freunde', icon: 'person', farbe: '#f27ba5' },
  { id: 'orte', titel: 'Orte', icon: 'nadel', farbe: '#f7a56b' },
  { id: 'minijob', titel: 'Minijob', icon: 'dollar', farbe: '#5fd38a' },
]
const VON_TYP: Record<JobOrt['typ'], Ebene | null> = { zuhause: null, fitx: 'sport', praxis: 'jobs', freund: 'freunde', ort: 'orte', markt: 'orte', see: 'orte', minijob: 'minijob' }
export const ebeneVon = (o: JobOrt) => VON_TYP[o.typ]

const SPORT = /\b(gym|fitx|fitness|kraft|krafttraining|training|workout|lauf|laufen|lauftraining|joggen|rad|radfahren|radtour|rennrad|schwimmen|schwimmtraining|triathlon|yoga|bouldern|klettern|tennis)\b/i
/** Sport ist alles aus Garmin und dem Trainingsplan, im FitX oder mit einem Sportwort im Titel. */
export const istSport = (t: Termin, o: JobOrt | null) => t.quelle !== 'google' || o?.typ === 'fitx' || SPORT.test(t.titel)

const SCHLUESSEL = 'karte-ausgeblendet'
export function ladeAus(): Ebene[] {
  const alt = (localStorage.getItem(SCHLUESSEL) ?? '').split(',')
  return EBENEN.map((e) => e.id).filter((id) => alt.includes(id))
}
export const merkeAus = (aus: Ebene[]) => localStorage.setItem(SCHLUESSEL, aus.join(','))
