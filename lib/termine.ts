import 'server-only'
import { google, type calendar_v3 } from 'googleapis'
import type { CalendarEvent, Termin, TerminEingabe, TerminWoche, Wiederholung } from '@/lib/types'
import { fetchFromIcalUrl } from '@/lib/calendar'
import { getAuth } from '@/lib/googleCalendar'
import { fetchTrainingEvents } from '@/lib/trainingEvents'

// Termine für die Karte. Der Google Kalender bleibt die einzige Quelle: lesen und schreiben per API
// (Service-Account). Ohne Schlüssel wird nur gelesen, über die iCal-Adresse.

const ZONE = 'Europe/Berlin'
const TAG = /^\d{4}-\d{2}-\d{2}$/
const ZEIT = /^([01]\d|2[0-3]):[0-5]\d$/

export const REGELN: Record<Exclude<Wiederholung, ''>, string> = {
  taeglich: 'FREQ=DAILY',
  werktags: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
  woechentlich: 'FREQ=WEEKLY',
  zweiwoechentlich: 'FREQ=WEEKLY;INTERVAL=2',
  monatlich: 'FREQ=MONTHLY',
}

const berlinTag = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(d)
const berlinZeit = (d: Date) => new Intl.DateTimeFormat('de-DE', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' }).format(d)
export function tagPlus(tag: string, n: number): string {
  const d = new Date(`${tag}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const istTag = (s: unknown): s is string => typeof s === 'string' && TAG.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`)) && tagPlus(s, 0) === s

/** Kalender-ID aus der Env oder aus der iCal-Adresse. „primary“ wäre der Kalender des Service-Accounts, den niemand sieht. */
function kalenderId(): string {
  const ausIcal = process.env.GOOGLE_CALENDAR_ICAL_URL?.match(/\/ical\/([^/]+)\//)?.[1]
  const id = process.env.GOOGLE_CALENDAR_ID || (ausIcal && decodeURIComponent(ausIcal))
  if (!id) throw new Error('Keine Kalender-ID gesetzt')
  return id
}
const kalender = () => google.calendar({ version: 'v3', auth: getAuth() })
const hatSchluessel = () => !!process.env.GOOGLE_SERVICE_ACCOUNT_KEY

/** Zeitpunkte in Berliner Tage und Uhrzeiten übersetzen. Endet etwas um Mitternacht, zählt der Vortag. */
function zeiten(start: Date, ende: Date): Pick<Termin, 'tag' | 'bisTag' | 'von' | 'bis'> {
  const tag = berlinTag(start)
  const bis = berlinZeit(ende)
  const letzter = berlinTag(ende)
  return { tag, bisTag: bis === '00:00' && letzter > tag ? tagPlus(letzter, -1) : letzter, von: berlinZeit(start), bis }
}

function vonGoogle(e: calendar_v3.Schema$Event): Termin[] {
  if (!e.id || e.status === 'cancelled' || !e.start) return []
  const eigen = e.extendedProperties?.private ?? {}
  const zeit = e.start.date
    ? { tag: e.start.date, bisTag: e.end?.date && e.end.date > e.start.date ? tagPlus(e.end.date, -1) : e.start.date, von: null, bis: null }
    : e.start.dateTime
      ? zeiten(new Date(e.start.dateTime), new Date(e.end?.dateTime ?? e.start.dateTime))
      : null
  if (!zeit) return []
  // Das Termin-Fenster kennt nur einen Tag. Längere Termine sind gesperrt, sonst würde Speichern sie kürzen.
  const lang = e.start.date
    ? zeit.bisTag > zeit.tag
    : Date.parse(e.end?.dateTime ?? '') - Date.parse(e.start.dateTime ?? '') >= 86_400_000
  return [{
    id: e.id, titel: e.summary ?? '(kein Titel)', ...zeit, ort: e.location ?? null,
    ortId: eigen.ortId ?? null, wichtig: eigen.wichtig === '1', notiz: e.description ?? null,
    quelle: 'google', aenderbar: !lang, serieId: e.recurringEventId ?? null,
  }]
}

function vonIcal(e: CalendarEvent, quelle: Termin['quelle']): Termin {
  const start = new Date(e.start)
  const ende = new Date(e.end)
  const tag = quelle === 'training' ? e.start.slice(0, 10) : berlinTag(start)
  const letzter = quelle === 'training' ? tag : berlinTag(ende)
  const zeit = e.allDay ? { tag, bisTag: letzter > tag ? tagPlus(letzter, -1) : tag, von: null, bis: null } : zeiten(start, ende)
  return {
    id: e.id, titel: e.title, ...zeit, ort: e.location, ortId: null, wichtig: false,
    notiz: e.description, quelle, aenderbar: false, serieId: null,
  }
}

/** Alle Termine von `von` bis `bis` (Berliner Tage, beide eingeschlossen). */
export async function ladeTermine(von: string, bis: string): Promise<TerminWoche> {
  // Einen Tag Rand auf beiden Seiten holen und danach nach Berliner Tag filtern, das erspart die Sommerzeit-Rechnung.
  const start = new Date(`${tagPlus(von, -1)}T00:00:00Z`)
  const ende = new Date(`${tagPlus(bis, 2)}T00:00:00Z`)
  const hinweise: string[] = []
  let schreibbar = hatSchluessel()

  const perIcal = async (url: string | undefined, quelle: Termin['quelle'], name: string): Promise<Termin[]> => {
    if (!url) return []
    try {
      return (await fetchFromIcalUrl(url, start, ende, `${quelle}-`)).map((e) => vonIcal(e, quelle))
    } catch (err) {
      console.error(`[termine] ${name}:`, err instanceof Error ? err.message.replace(/https?:\S+/g, '[Adresse]') : err)
      hinweise.push(`${name} ist gerade nicht erreichbar.`)
      return []
    }
  }
  const ausGoogle = async (): Promise<Termin[]> => {
    if (schreibbar) {
      try {
        const alle: calendar_v3.Schema$Event[] = []
        let pageToken: string | undefined
        do {
          const { data } = await kalender().events.list({
            calendarId: kalenderId(), timeMin: start.toISOString(), timeMax: ende.toISOString(),
            singleEvents: true, orderBy: 'startTime', maxResults: 250, pageToken,
          })
          alle.push(...(data.items ?? []))
          pageToken = data.nextPageToken ?? undefined
        } while (pageToken)
        return alle.flatMap(vonGoogle)
      } catch (err) {
        console.error('[termine] Google-API:', err instanceof Error ? err.message : err)
        schreibbar = false
        hinweise.push(`Termine lassen sich gerade nur ansehen. ${googleFehler(err)}`)
      }
    } else {
      hinweise.push('Termine lassen sich hier nur ansehen, der Google-Schlüssel (GOOGLE_SERVICE_ACCOUNT_KEY) fehlt.')
    }
    return perIcal(process.env.GOOGLE_CALENDAR_ICAL_URL, 'google', 'Der Google Kalender')
  }

  const [eigene, garmin, training] = await Promise.all([
    ausGoogle(),
    perIcal(process.env.GARMIN_ICAL_URL, 'garmin', 'Der Garmin-Kalender'),
    fetchTrainingEvents(von, bis),
  ])
  const termine = [...eigene, ...garmin, ...training.map((e) => vonIcal(e, 'training'))]
    .filter((t) => t.tag <= bis && t.bisTag >= von)
    .sort((a, b) => a.tag.localeCompare(b.tag) || (a.von ?? '').localeCompare(b.von ?? ''))
  return { termine, schreibbar, hinweis: hinweise.join(' ') || null }
}

/** Eingabe aus dem Browser prüfen. */
export function pruefeTermin(body: unknown): { termin: TerminEingabe; fehler: null } | { termin: null; fehler: string } {
  const nein = (fehler: string) => ({ termin: null, fehler })
  if (!body || typeof body !== 'object') return nein('Ungültige Eingabe')
  const b = body as Record<string, unknown>
  const text = (key: string, max: number) => (typeof b[key] === 'string' ? b[key].trim().slice(0, max) : '') || null
  const titel = text('titel', 300)
  if (!titel) return nein('Titel fehlt')
  if (!istTag(b.tag)) return nein('Datum fehlt')
  const von = text('von', 5)
  const bis = text('bis', 5)
  if (von || bis) {
    if (!von || !bis || !ZEIT.test(von) || !ZEIT.test(bis)) return nein('Trag Beginn und Ende ein')
    if (von === bis) return nein('Beginn und Ende sind gleich')
  }
  const wiederholung = typeof b.wiederholung === 'string' ? b.wiederholung : ''
  if (wiederholung && !Object.hasOwn(REGELN, wiederholung)) return nein('Unbekannte Wiederholung')
  const wochentag = new Date(`${b.tag}T12:00:00Z`).getUTCDay()
  if (wiederholung === 'werktags' && (wochentag === 0 || wochentag === 6)) return nein('Eine Serie von Montag bis Freitag muss an einem Werktag beginnen')
  const serieBis = text('serieBis', 10)
  if (serieBis && (!istTag(serieBis) || serieBis < b.tag)) return nein('Das Ende der Serie liegt vor dem ersten Termin')
  return {
    termin: {
      titel, tag: b.tag, von, bis, ort: text('ort', 500), ortId: text('ortId', 60), wichtig: b.wichtig === true,
      notiz: text('notiz', 5000), wiederholung: wiederholung as Wiederholung, serieBis,
    },
    fehler: null,
  }
}

/** Felder für Google. Liegt das Ende vor dem Beginn, endet der Termin am nächsten Tag. */
export function googleFelder(t: TerminEingabe): calendar_v3.Schema$Event {
  // null löscht beim Ändern den jeweils anderen Typ (ganztägig oder mit Uhrzeit).
  const zeit = t.von && t.bis
    ? {
        start: { dateTime: `${t.tag}T${t.von}:00`, timeZone: ZONE, date: null },
        end: { dateTime: `${t.bis < t.von ? tagPlus(t.tag, 1) : t.tag}T${t.bis}:00`, timeZone: ZONE, date: null },
      }
    : { start: { date: t.tag, dateTime: null }, end: { date: tagPlus(t.tag, 1), dateTime: null } }
  return {
    summary: t.titel,
    location: t.ort ?? '',
    description: t.notiz ?? '',
    ...zeit,
    extendedProperties: { private: { ortId: t.ortId ?? '', wichtig: t.wichtig ? '1' : '' } },
  }
}

export function serienRegel(t: TerminEingabe): string[] | undefined {
  if (!t.wiederholung) return undefined
  const ende = t.serieBis ? `;UNTIL=${t.serieBis.replaceAll('-', '')}${t.von ? 'T235959Z' : ''}` : ''
  return [`RRULE:${REGELN[t.wiederholung]}${ende}`]
}

export async function legeAn(t: TerminEingabe): Promise<void> {
  await kalender().events.insert({ calendarId: kalenderId(), requestBody: { ...googleFelder(t), recurrence: serienRegel(t) } })
}

/** Einen Termin ändern. Bei `serie` bleibt der erste Tag der Serie, Uhrzeit und Rest ändern sich für alle. */
export async function aendere(id: string, t: TerminEingabe, serie: boolean): Promise<void> {
  const k = kalender()
  const calendarId = kalenderId()
  let tag = t.tag
  if (serie) {
    const { data } = await k.events.get({ calendarId, eventId: id })
    const beginn = data.start?.date ?? (data.start?.dateTime ? berlinTag(new Date(data.start.dateTime)) : null)
    if (!beginn) throw new Error('Serie ohne Beginn')
    tag = beginn
  }
  await k.events.patch({ calendarId, eventId: id, requestBody: googleFelder({ ...t, tag }) })
}

export async function loesche(id: string): Promise<void> {
  await kalender().events.delete({ calendarId: kalenderId(), eventId: id })
}

export function googleFehler(err: unknown): string {
  if (!hatSchluessel()) return 'Der Google-Schlüssel (GOOGLE_SERVICE_ACCOUNT_KEY) fehlt.'
  const code = Number((err as { code?: unknown } | null)?.code)
  if (code === 403 || code === 404) return 'Der Service-Account hat keinen Zugriff auf den Kalender, oder der Termin existiert nicht mehr.'
  if (code === 410) return 'Der Termin wurde schon gelöscht.'
  return 'Google hat die Anfrage nicht angenommen.'
}
