import { NextRequest, NextResponse } from 'next/server'
import { holeFehlendeStrecken, ladeStrecken } from '@/lib/strecken'

export const maxDuration = 60

/** Gespeicherte Strecken aus Supabase, mit ?ab=JJJJ-MM-TT nur neuere. */
export async function GET(req: NextRequest) {
  const ab = req.nextUrl.searchParams.get('ab') ?? ''
  try {
    return NextResponse.json(await ladeStrecken(/^\d{4}-\d{2}-\d{2}$/.test(ab) ? ab : ''))
  } catch (err) {
    console.error('[sport/strecken] GET error:', err)
    return NextResponse.json({ error: 'Strecken konnten nicht geladen werden' }, { status: 500 })
  }
}

/** Holt die nächsten fehlenden Strecken bei Garmin. Nur auf Klick. */
export async function POST() {
  try {
    return NextResponse.json(await holeFehlendeStrecken(10))
  } catch (err) {
    console.error('[sport/strecken] POST error:', err)
    return NextResponse.json({ error: 'Garmin ist gerade nicht erreichbar' }, { status: 502 })
  }
}
