import { NextRequest, NextResponse } from 'next/server'
import { istId } from '@/lib/hobbys'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

/** Dieselbe Einkaufsliste, die auch der Telegram-Bot zeigt und abhakt (knowledge_entries, source "einkauf"). */
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('knowledge_entries').select('id, raw_text').eq('source', 'einkauf').eq('user_id', 'me').order('created_at')
  if (error) {
    console.error('[einkauf] GET error:', error)
    return NextResponse.json({ error: 'Einkaufsliste konnte nicht geladen werden' }, { status: 500 })
  }
  return NextResponse.json(data.map((z) => ({ id: z.id, text: z.raw_text })))
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { artikel?: unknown } | null
  const artikel = Array.isArray(body?.artikel)
    ? [...new Set(body.artikel.flatMap((a) => (typeof a === 'string' && a.trim() ? [a.trim().slice(0, 120)] : [])))].slice(0, 80)
    : []
  if (!artikel.length) return NextResponse.json({ error: 'Nichts zum Eintragen' }, { status: 400 })
  const { error } = await supabaseAdmin.from('knowledge_entries').insert(
    artikel.map((a) => ({ raw_text: a, category: 'Einkauf', summary: a.slice(0, 80), tags: ['einkauf'], source: 'einkauf', user_id: 'me' })),
  )
  if (error) {
    console.error('[einkauf] POST error:', error)
    return NextResponse.json({ error: 'Speichern hat nicht geklappt' }, { status: 500 })
  }
  return GET()
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id') ?? ''
  if (!istId(id)) return NextResponse.json({ error: 'Nicht gefunden' }, { status: 404 })
  const { error } = await supabaseAdmin.from('knowledge_entries').delete().eq('id', id).eq('source', 'einkauf').eq('user_id', 'me')
  if (error) {
    console.error('[einkauf] DELETE error:', error)
    return NextResponse.json({ error: 'Abhaken hat nicht geklappt' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
