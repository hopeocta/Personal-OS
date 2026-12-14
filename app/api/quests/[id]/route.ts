import { NextRequest, NextResponse } from 'next/server'
import { pruefeQuest, QUEST_SPALTEN } from '@/lib/quests'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const { felder, fehler } = pruefeQuest(await req.json().catch(() => null))
  if (fehler || !Object.keys(felder).length) return NextResponse.json({ error: fehler ?? 'Nichts zu ändern' }, { status: 400 })
  const { data, error } = await supabaseAdmin.from('quests').update(felder).eq('id', id).select(QUEST_SPALTEN).single()
  if (error) {
    console.error('[quests] PATCH error:', error)
    return NextResponse.json({ error: 'Quest konnte nicht gespeichert werden' }, { status: 500 })
  }
  return NextResponse.json(data)
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const { error } = await supabaseAdmin.from('quests').delete().eq('id', id)
  if (error) {
    console.error('[quests] DELETE error:', error)
    return NextResponse.json({ error: 'Quest konnte nicht gelöscht werden' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
