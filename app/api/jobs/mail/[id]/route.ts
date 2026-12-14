import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

/** Ganzen Mailverlauf einer Praxis zuordnen ({ praxis_id }) oder ausblenden ({ ignoriert: true }). */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const b = await req.json().catch(() => null)
  const update: Record<string, unknown> = {}
  if (typeof b?.praxis_id === 'string') update.praxis_id = b.praxis_id
  if (b?.ignoriert === true) update.ignoriert = true
  if (!Object.keys(update).length) return NextResponse.json({ error: 'Nichts zu ändern' }, { status: 400 })

  const { data: mail, error: e1 } = await supabaseAdmin
    .from('jobsuche_mails').select('thread_id').eq('id', id).maybeSingle()
  if (e1 || !mail) return NextResponse.json({ error: e1?.message ?? 'Mail nicht gefunden' }, { status: e1 ? 500 : 404 })

  const { error } = await supabaseAdmin.from('jobsuche_mails').update(update).eq('thread_id', mail.thread_id)
  if (error) {
    console.error('[jobs/mail/id] PATCH error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
