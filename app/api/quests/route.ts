import { NextRequest, NextResponse } from 'next/server'
import { pruefeQuest, QUEST_SPALTEN } from '@/lib/quests'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('quests')
    .select(QUEST_SPALTEN)
    .eq('user_id', 'me')
    .order('wichtig', { ascending: false })
    .order('faellig', { ascending: true, nullsFirst: false })
    .order('created_at')
  if (error) {
    console.error('[quests] GET error:', error)
    return NextResponse.json({ error: 'Quests konnten nicht geladen werden' }, { status: 500 })
  }
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const { felder, fehler } = pruefeQuest(await req.json().catch(() => null))
  if (fehler || !felder.titel) return NextResponse.json({ error: fehler ?? 'Titel fehlt' }, { status: 400 })
  const { data, error } = await supabaseAdmin.from('quests').insert(felder).select(QUEST_SPALTEN).single()
  if (error) {
    console.error('[quests] POST error:', error)
    return NextResponse.json({ error: 'Quest konnte nicht gespeichert werden' }, { status: 500 })
  }
  return NextResponse.json(data)
}
