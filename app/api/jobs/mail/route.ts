import { NextRequest, NextResponse } from 'next/server'
import { sendeMail } from '@/lib/gmail'
import type { Anhang } from '@/lib/mailFormat'
import { holeUnterlagen, pruefeName } from '@/lib/unterlagen'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export const maxDuration = 60

const MAX_ANHANG = 4_000_000 // base64-Zeichen, Vercel erlaubt 4,5 MB pro Anfrage
const MAX_GESAMT = 24_000_000 // base64-Zeichen (18 MB Dateien), Gmail nimmt höchstens 25 MB pro Mail

/** Verschickt eine echte E-Mail. Nur durch Klick auf „Senden" ausgelöst. */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null)
  const an = typeof b?.an === 'string' ? b.an.trim() : ''
  const betreff = typeof b?.betreff === 'string' ? b.betreff.trim().slice(0, 300) : ''
  const text = typeof b?.text === 'string' ? b.text.trim().slice(0, 20000) : ''
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(an)) {
    return NextResponse.json({ error: 'E-Mail-Adresse der Praxis fehlt oder ist ungültig' }, { status: 400 })
  }
  if (!betreff || !text) return NextResponse.json({ error: 'Betreff und Text dürfen nicht leer sein' }, { status: 400 })

  const anhaenge: Anhang[] = []
  for (const a of Array.isArray(b.anhaenge) ? b.anhaenge : []) {
    if (typeof a?.name !== 'string' || typeof a?.base64 !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(a.base64)) {
      return NextResponse.json({ error: 'Anhang ist beschädigt' }, { status: 400 })
    }
    const typ = /^[\w.+-]+\/[\w.+-]+$/.test(a.typ) ? a.typ : 'application/octet-stream'
    anhaenge.push({ name: a.name.slice(0, 200), typ, base64: a.base64 })
  }
  if (anhaenge.reduce((s, a) => s + a.base64.length, 0) > MAX_ANHANG) {
    return NextResponse.json({ error: 'Anhänge sind zusammen größer als 3 MB' }, { status: 413 })
  }

  const namen: string[] = []
  for (const n of Array.isArray(b.unterlagen) ? b.unterlagen : []) {
    const name = pruefeName(n)
    if (!name) return NextResponse.json({ error: 'Unbekannte Unterlage' }, { status: 400 })
    namen.push(name)
  }

  try {
    const alle = [...(await holeUnterlagen(namen)), ...anhaenge]
    if (alle.reduce((s, a) => s + a.base64.length, 0) > MAX_GESAMT) {
      return NextResponse.json({ error: 'Alle Anhänge zusammen sind größer als 18 MB' }, { status: 413 })
    }
    await sendeMail({
      an, betreff, text, anhaenge: alle,
      praxisId: typeof b.praxis_id === 'string' ? b.praxis_id : null,
      antwortAuf: typeof b.antwort_auf === 'string' ? b.antwort_auf : null,
    })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[jobs/mail] Senden fehlgeschlagen:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Senden fehlgeschlagen' }, { status: 502 })
  }
}

/** Mails als gelesen markieren: { ids: [...] }. Ändert nichts in Gmail. */
export async function PATCH(req: NextRequest) {
  const b = await req.json().catch(() => null)
  const ids = Array.isArray(b?.ids) ? b.ids.filter((i: unknown) => typeof i === 'string').slice(0, 200) : []
  if (!ids.length) return NextResponse.json({ error: 'Keine Mails angegeben' }, { status: 400 })
  const { error } = await supabaseAdmin.from('jobsuche_mails').update({ gelesen: true }).in('id', ids)
  if (error) {
    console.error('[jobs/mail] PATCH error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
