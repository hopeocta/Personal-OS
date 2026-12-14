import { NextRequest, NextResponse } from 'next/server'
import { istId, pruefeProjekt, PROJEKT_SPALTEN } from '@/lib/hobbys'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const { felder, fehler } = pruefeProjekt(await req.json().catch(() => null))
  if (fehler || !istId(id) || !Object.keys(felder).length) return NextResponse.json({ error: fehler ?? 'Nichts zu ändern' }, { status: 400 })
  const { data, error } = await supabaseAdmin.from('hobby_projekte').update(felder).eq('id', id).eq('user_id', 'me').select(PROJEKT_SPALTEN).single()
  if (error) {
    console.error('[hobby_projekte] PATCH error:', error)
    return NextResponse.json({ error: 'Speichern hat nicht geklappt' }, { status: 500 })
  }
  return NextResponse.json(data)
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  if (!istId(id)) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 })
  const { error } = await supabaseAdmin.from('hobby_projekte').delete().eq('id', id).eq('user_id', 'me')
  if (error) {
    console.error('[hobby_projekte] DELETE error:', error)
    return NextResponse.json({ error: 'Löschen hat nicht geklappt' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
