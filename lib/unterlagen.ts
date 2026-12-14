import 'server-only'
import type { Unterlage } from '@/lib/types'
import type { Anhang } from '@/lib/mailFormat'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

// Bewerbungsunterlagen im privaten Bucket. Storage-Pfade erlauben keine Umlaute,
// deshalb ist der Dateiname im Pfad als base64url kodiert. Gleicher Name ersetzt die alte Datei.
const ORDNER = 'bewerbung'
export const MAX_DATEI = 10_000_000
const TYPEN: Record<string, string> = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}
const speicher = () => supabaseAdmin.storage.from('documents')
const pfad = (name: string) => `${ORDNER}/${Buffer.from(name, 'utf8').toString('base64url')}`
const typVon = (name: string) => TYPEN[name.split('.').at(-1)?.toLowerCase() ?? '']

export function pruefeName(name: unknown): string | null {
  if (typeof name !== 'string') return null
  const n = name.normalize('NFC').trim()
  return n && n.length <= 120 && !/[\\/\r\n]/.test(n) && typVon(n) ? n : null
}

export async function listeUnterlagen(): Promise<Unterlage[]> {
  const { data, error } = await speicher().list(ORDNER, { limit: 100 })
  if (error) throw new Error(error.message)
  return data
    .filter((d) => d.id && !d.name.startsWith('.'))
    .map((d) => ({ name: Buffer.from(d.name, 'base64url').toString('utf8'), groesse: Number(d.metadata?.size ?? 0) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'))
}

/** Einmal-Adresse, an die der Browser die Datei direkt schickt (an Vercels 4,5-MB-Grenze vorbei). */
export async function uploadAdresse(name: string): Promise<string> {
  const { data, error } = await speicher().createSignedUploadUrl(pfad(name), { upsert: true })
  if (error) throw new Error(error.message)
  return data.signedUrl
}

export async function loescheUnterlage(name: string): Promise<void> {
  const { error } = await speicher().remove([pfad(name)])
  if (error) throw new Error(error.message)
}

/** Dateien für eine Mail laden. Fehlt eine, geht die Mail nicht raus. */
export function holeUnterlagen(namen: string[]): Promise<Anhang[]> {
  return Promise.all(namen.map(async (name) => {
    const { data, error } = await speicher().download(pfad(name))
    if (error) throw new Error(`Unterlage „${name}“ konnte nicht geladen werden`)
    return { name, typ: typVon(name) ?? 'application/octet-stream', base64: Buffer.from(await data.arrayBuffer()).toString('base64') }
  }))
}
