import { NextRequest, NextResponse } from 'next/server'
import { pruefeRezept, REZEPT_SPALTEN } from '@/lib/hobbys'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET() {
  const { data, error } = await supabaseAdmin.from('rezepte').select(REZEPT_SPALTEN).eq('user_id', 'me').order('titel')
  if (error) {
    console.error('[rezepte] GET error:', error)
    return NextResponse.json({ error: 'Rezepte konnten nicht geladen werden' }, { status: 500 })
  }
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const { felder, fehler } = pruefeRezept(await req.json().catch(() => null))
  if (fehler || !felder.titel) return NextResponse.json({ error: fehler ?? 'Titel fehlt' }, { status: 400 })
  const { data, error } = await supabaseAdmin.from('rezepte').insert(felder).select(REZEPT_SPALTEN).single()
  if (error) {
    console.error('[rezepte] POST error:', error)
    return NextResponse.json({ error: 'Speichern hat nicht geklappt' }, { status: 500 })
  }
  return NextResponse.json(data)
}
