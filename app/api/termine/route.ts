import { NextRequest, NextResponse } from 'next/server'
import { googleFehler, istTag, ladeTermine, legeAn, pruefeTermin, tagPlus } from '@/lib/termine'

export const runtime = 'nodejs'
export const maxDuration = 30

/** Termine eines Zeitraums: ?von=JJJJ-MM-TT&bis=JJJJ-MM-TT (höchstens sechs Wochen). */
export async function GET(req: NextRequest) {
  const von = req.nextUrl.searchParams.get('von')
  const bis = req.nextUrl.searchParams.get('bis')
  if (!istTag(von) || !istTag(bis) || bis < von || bis > tagPlus(von, 42)) {
    return NextResponse.json({ error: 'Ungültiger Zeitraum' }, { status: 400 })
  }
  try {
    return NextResponse.json(await ladeTermine(von, bis))
  } catch (err) {
    console.error('[termine] GET:', err)
    return NextResponse.json({ error: 'Termine konnten nicht geladen werden' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const { termin, fehler } = pruefeTermin(await req.json().catch(() => null))
  if (!termin) return NextResponse.json({ error: fehler }, { status: 400 })
  try {
    await legeAn(termin)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[termine] POST:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: `Nicht gespeichert. ${googleFehler(err)}` }, { status: 502 })
  }
}
