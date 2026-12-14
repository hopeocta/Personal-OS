import type { JobStatus } from '@/lib/types'

export const STATUS: JobStatus[] = ['Offen', 'Beworben', 'Pending', 'Angebot', 'Absage']

type Antwort<T> = { ok: true; daten: T } | { ok: false; fehler: string }

export async function api<T = unknown>(url: string, method = 'GET', body?: unknown): Promise<Antwort<T>> {
  try {
    const r = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
    const daten = await r.json().catch(() => null)
    if (!r.ok || !daten) return { ok: false, fehler: daten?.error ?? `Serverfehler (${r.status})` }
    return { ok: true, daten: daten as T }
  } catch (err) {
    console.error('[jobsuche]', url, err)
    return { ok: false, fehler: 'Keine Verbindung zum Server' }
  }
}
