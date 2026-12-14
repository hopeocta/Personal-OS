import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

/** Bewerbungsvorlage speichern: { betreff, text }. */
export async function PUT(req: NextRequest) {
  const b = await req.json().catch(() => null)
  if (typeof b?.betreff !== 'string' || typeof b?.text !== 'string') {
    return NextResponse.json({ error: 'Betreff oder Text fehlt' }, { status: 400 })
  }
  const { error } = await supabaseAdmin.from('jobsuche_vorlage').upsert({
    user_id: 'me', betreff: b.betreff.slice(0, 300), text: b.text.slice(0, 20000), updated_at: new Date().toISOString(),
  })
  if (error) {
    console.error('[jobs/vorlage] PUT:', error)
    return NextResponse.json({ error: 'Entwurf konnte nicht gespeichert werden' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
