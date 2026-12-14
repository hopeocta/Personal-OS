import { NextResponse } from 'next/server'
import { holeFehlendeStrecken, ladeStrecken } from '@/lib/strecken'

export const maxDuration = 60

/** Gespeicherte Strecken aus Supabase. */
export async function GET() {
  try {
    return NextResponse.json(await ladeStrecken())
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
