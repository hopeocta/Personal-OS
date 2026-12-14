import { NextRequest, NextResponse } from 'next/server'
import { ladeJobDaten, pruefeOrt, ORT_SPALTEN } from '@/lib/jobsuche'
import { ordneMailsZu } from '@/lib/gmail'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET() {
  try {
    return NextResponse.json(await ladeJobDaten())
  } catch (err) {
    console.error('[jobs] GET error:', err)
    return NextResponse.json({ error: 'Daten konnten nicht geladen werden' }, { status: 500 })
  }
}

/** Einen Ort anlegen oder mehrere importieren: { orte: [...] }. Schon importierte Orte bleiben unverändert. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const liste: unknown[] = Array.isArray(body?.orte) ? body.orte : []
  if (!liste.length || liste.length > 500) {
    return NextResponse.json({ error: 'Zwischen 1 und 500 Orte erwartet' }, { status: 400 })
  }

  const zeilen: Record<string, unknown>[] = []
  for (const eintrag of liste) {
    const { felder, fehler } = pruefeOrt(eintrag)
    if (fehler || !felder.name) return NextResponse.json({ error: fehler ?? 'Name fehlt' }, { status: 400 })
    zeilen.push({
      typ: 'praxis', status: 'Offen', adresse: null, lat: null, lng: null, website: null, email: null,
      telefon: null, ansprechpartner: null, fahrtweg: null, leistungen: null, notizen: null,
      interview_am: null, google_url: null,
      oeffnungszeiten: null, quelle: null, recherchiert_am: null, ...felder,
    })
  }

  const { data, error } = await supabaseAdmin
    .from('jobsuche_orte')
    .upsert(zeilen, { onConflict: 'user_id,google_url', ignoreDuplicates: true })
    .select(ORT_SPALTEN)
  if (error) {
    console.error('[jobs] POST error:', error)
    const text = error.message.includes('ein_zuhause') ? 'Es gibt schon ein Zuhause' : error.message
    return NextResponse.json({ error: text }, { status: 500 })
  }
  await ordneMailsZu().catch((err) => console.error('[jobs] Mail-Zuordnung:', err))
  return NextResponse.json({ orte: data })
}
