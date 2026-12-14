import { NextRequest, NextResponse } from 'next/server'
import { pruefeOrt, ORT_SPALTEN } from '@/lib/jobsuche'
import { ordneMailsZu } from '@/lib/gmail'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const { felder, fehler } = pruefeOrt(await req.json().catch(() => null))
  if (fehler) return NextResponse.json({ error: fehler }, { status: 400 })

  const { data, error } = await supabaseAdmin
    .from('jobsuche_orte')
    .update({ ...felder, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select(ORT_SPALTEN)
    .single()
  if (error) {
    console.error('[jobs] PATCH error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (felder.email) await ordneMailsZu().catch((err) => console.error('[jobs] Mail-Zuordnung:', err))
  return NextResponse.json(data)
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params
  const { error } = await supabaseAdmin.from('jobsuche_orte').delete().eq('id', id)
  if (error) {
    console.error('[jobs] DELETE error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
