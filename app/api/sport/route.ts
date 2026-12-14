import { NextResponse } from 'next/server'
import { ladeSport } from '@/lib/sport'

/** Level, Wochenquests und Erfolge, berechnet aus den Garmin-Daten in Supabase. */
export async function GET() {
  try {
    return NextResponse.json(await ladeSport())
  } catch (err) {
    console.error('[sport] GET error:', err)
    return NextResponse.json({ error: 'Sportdaten konnten nicht geladen werden' }, { status: 500 })
  }
}
