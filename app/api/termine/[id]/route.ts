import { NextRequest, NextResponse } from 'next/server'
import { aendere, googleFehler, loesche, pruefeTermin } from '@/lib/termine'

export const runtime = 'nodejs'
export const maxDuration = 30

type Ctx = { params: Promise<{ id: string }> }

/** Termin ändern. Mit ?serie=1 ist `id` die Serie, und die Änderung gilt für alle Termine. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const { termin, fehler } = pruefeTermin(await req.json().catch(() => null))
  if (!termin) return NextResponse.json({ error: fehler }, { status: 400 })
  try {
    await aendere(id, termin, req.nextUrl.searchParams.get('serie') === '1')
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[termine] PATCH:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: `Nicht gespeichert. ${googleFehler(err)}` }, { status: 502 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  try {
    await loesche(id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[termine] DELETE:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: `Nicht gelöscht. ${googleFehler(err)}` }, { status: 502 })
  }
}
