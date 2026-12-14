import { NextRequest, NextResponse } from 'next/server'
import { istId } from '@/lib/hobbys'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { BESTWERT_EINHEITEN, type Bestwert } from '@/lib/types'

const SPALTEN = 'id, uebung, wert, einheit, wdh, datum'

async function alle() {
  const { data, error } = await supabaseAdmin.from('bestwerte').select(SPALTEN).eq('user_id', 'me').order('datum', { ascending: false }).order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data.map((b) => ({ ...b, wert: Number(b.wert) })) as Bestwert[]
}

const fehlerAntwort = (wo: string, err: unknown, text: string) => {
  console.error(`[bestwerte] ${wo} error:`, err)
  return NextResponse.json({ error: text }, { status: 500 })
}

export async function GET() {
  try {
    return NextResponse.json(await alle())
  } catch (err) {
    return fehlerAntwort('GET', err, 'Bestwerte konnten nicht geladen werden')
  }
}

export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null
  const falsch = (error: string) => NextResponse.json({ error }, { status: 400 })
  const name = typeof b?.uebung === 'string' ? b.uebung.trim().slice(0, 80) : ''
  const wert = Number(String(b?.wert ?? '').replace(',', '.'))
  const wdh = b?.wdh ? Number(b.wdh) : null
  const datum = String(b?.datum ?? '')
  const einheit = BESTWERT_EINHEITEN.find((e) => e === b?.einheit)
  if (!name) return falsch('Übung fehlt')
  if (!(wert > 0 && wert < 10000)) return falsch('Der Wert muss eine Zahl über 0 sein')
  if (!einheit) return falsch('Einheit ist ungültig')
  if (wdh !== null && (!Number.isInteger(wdh) || wdh < 1 || wdh > 200)) return falsch('Wiederholungen: ganze Zahl von 1 bis 200')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || Number.isNaN(Date.parse(datum))) return falsch('Datum ist ungültig')
  try {
    // Gleiche Übung in anderer Schreibweise landet im selben Verlauf und behält ihre Einheit.
    const da = (await alle()).find((x) => x.uebung.toLowerCase() === name.toLowerCase())
    const { error } = await supabaseAdmin.from('bestwerte').insert({ uebung: da?.uebung ?? name, einheit: da?.einheit ?? einheit, wert, wdh, datum })
    if (error) throw new Error(error.message)
    return NextResponse.json(await alle())
  } catch (err) {
    return fehlerAntwort('POST', err, 'Speichern hat nicht geklappt')
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id') ?? ''
  if (!istId(id)) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 })
  const { error } = await supabaseAdmin.from('bestwerte').delete().eq('id', id).eq('user_id', 'me')
  if (error) return fehlerAntwort('DELETE', error, 'Löschen hat nicht geklappt')
  return NextResponse.json({ ok: true })
}
