import 'server-only'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { listeUnterlagen } from '@/lib/unterlagen'
import type { JobDaten, JobMail, JobOrt, JobVorlage, GmailStatus } from '@/lib/types'

export const ORT_SPALTEN =
  'id, typ, name, adresse, lat, lng, website, email, telefon, ansprechpartner, fahrtweg, leistungen, status, notizen, interview_am, google_url, oeffnungszeiten, quelle, recherchiert_am'

const TEXTFELDER = [
  'name', 'adresse', 'website', 'email', 'telefon', 'ansprechpartner',
  'fahrtweg', 'leistungen', 'notizen', 'interview_am', 'google_url',
  'oeffnungszeiten', 'quelle', 'recherchiert_am',
] as const
const STATUS = ['Offen', 'Beworben', 'Pending', 'Angebot', 'Absage']
const TYPEN = ['praxis', 'fitx', 'zuhause', 'ort', 'freund', 'markt', 'see', 'minijob']

/** Nur bekannte Felder übernehmen, leere Strings werden null. */
export function pruefeOrt(body: unknown): { felder: Record<string, unknown>; fehler: string | null } {
  if (!body || typeof body !== 'object') return { felder: {}, fehler: 'Ungültige Eingabe' }
  const b = body as Record<string, unknown>
  const felder: Record<string, unknown> = {}

  for (const key of TEXTFELDER) {
    if (!(key in b)) continue
    const wert = typeof b[key] === 'string' ? b[key].trim().slice(0, 5000) : ''
    felder[key] = wert || null
  }
  if ('name' in felder && !felder.name) return { felder, fehler: 'Name fehlt' }
  if (felder.interview_am && Number.isNaN(Date.parse(String(felder.interview_am)))) {
    return { felder, fehler: 'Interview-Datum ist ungültig' }
  }
  if (felder.recherchiert_am && Number.isNaN(Date.parse(String(felder.recherchiert_am)))) {
    return { felder, fehler: 'Recherche-Datum ist ungültig' }
  }
  if ('status' in b) {
    if (!STATUS.includes(String(b.status))) return { felder, fehler: 'Unbekannter Status' }
    felder.status = b.status
  }
  if ('typ' in b) {
    if (!TYPEN.includes(String(b.typ))) return { felder, fehler: 'Unbekannter Typ' }
    felder.typ = b.typ
  }
  for (const [key, max] of [['lat', 90], ['lng', 180]] as const) {
    if (!(key in b)) continue
    const zahl = b[key]
    if (zahl === null) felder[key] = null
    else if (typeof zahl === 'number' && Number.isFinite(zahl) && Math.abs(zahl) <= max) felder[key] = zahl
    else return { felder, fehler: 'Ungültige Koordinaten' }
  }
  return { felder, fehler: null }
}

export async function ladeJobDaten(): Promise<JobDaten> {
  const [orte, mails, gmail, vorlage, minijob, unterlagen] = await Promise.all([
    supabaseAdmin.from('jobsuche_orte').select(ORT_SPALTEN).eq('user_id', 'me').order('name'),
    supabaseAdmin
      .from('jobsuche_mails')
      .select('id, thread_id, praxis_id, richtung, von_name, von_email, an_email, betreff, text, gesendet_am, gelesen')
      .eq('user_id', 'me')
      .eq('ignoriert', false)
      .order('gesendet_am', { ascending: false })
      .limit(500),
    // Nie Token oder Secret auswählen: das Ergebnis geht an den Browser.
    supabaseAdmin.from('gmail_auth').select('email, letzter_sync, fehler').eq('user_id', 'me').maybeSingle(),
    supabaseAdmin.from('jobsuche_vorlage').select('betreff, text').eq('user_id', 'me').maybeSingle(),
    // Eigene Zeile für die Minijob-Anfrage, der Schlüssel der Tabelle ist user_id.
    supabaseAdmin.from('jobsuche_vorlage').select('betreff, text').eq('user_id', 'me:minijob').maybeSingle(),
    listeUnterlagen().catch((err) => { console.error('[jobs] Unterlagen:', err); return null }),
  ])
  const fehler = orte.error ?? mails.error ?? gmail.error ?? vorlage.error ?? minijob.error
  if (fehler) throw new Error(fehler.message)
  return {
    orte: (orte.data ?? []) as JobOrt[],
    mails: ((mails.data ?? []) as JobMail[]).reverse(),
    gmail: gmail.data as GmailStatus,
    vorlage: (vorlage.data as JobVorlage | null) ?? { betreff: 'Bewerbung als Assistenzzahnarzt', text: '' },
    vorlageMinijob: (minijob.data as JobVorlage | null) ?? { betreff: '', text: '' },
    unterlagen,
  }
}
