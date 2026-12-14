import { NextRequest, NextResponse } from 'next/server'
import { pruefeProjekt, PROJEKT_SPALTEN } from '@/lib/hobbys'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET() {
  const { data, error } = await supabaseAdmin.from('hobby_projekte').select(PROJEKT_SPALTEN).eq('user_id', 'me').order('updated_at', { ascending: false })
  if (error) {
    console.error('[hobby_projekte] GET error:', error)
    return NextResponse.json({ error: 'Projekte konnten nicht geladen werden' }, { status: 500 })
  }
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const { felder, fehler } = pruefeProjekt(await req.json().catch(() => null))
  if (fehler || !felder.titel) return NextResponse.json({ error: fehler ?? 'Titel fehlt' }, { status: 400 })
  const { data, error } = await supabaseAdmin.from('hobby_projekte').insert(felder).select(PROJEKT_SPALTEN).single()
  if (error) {
    console.error('[hobby_projekte] POST error:', error)
    return NextResponse.json({ error: 'Speichern hat nicht geklappt' }, { status: 500 })
  }
  return NextResponse.json(data)
}
