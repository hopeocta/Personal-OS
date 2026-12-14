import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import type { HeuteDaten } from '@/lib/types'

/** Neueste Erholungswerte aus Garmin. Liest nur aus Supabase. */
export async function GET() {
  const [schlaf, batterie, belastung] = await Promise.all([
    supabaseAdmin
      .from('garmin_sleep')
      .select('date, sleep_score, hrv_nightly, total_sleep_min, deep_sleep_min')
      .eq('user_id', 'me').not('sleep_score', 'is', null)
      .order('date', { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin
      .from('garmin_body_battery')
      .select('date, morning_score')
      .eq('user_id', 'me').not('morning_score', 'is', null)
      .order('date', { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin
      .from('garmin_training')
      .select('date, acwr')
      .eq('user_id', 'me').not('acwr', 'is', null)
      .order('date', { ascending: false }).limit(1).maybeSingle(),
  ])
  const fehler = schlaf.error ?? batterie.error ?? belastung.error
  if (fehler) {
    console.error('[heute] GET error:', fehler)
    return NextResponse.json({ error: 'Erholungswerte konnten nicht geladen werden' }, { status: 500 })
  }
  const daten: HeuteDaten = { schlaf: schlaf.data, batterie: batterie.data, belastung: belastung.data }
  return NextResponse.json(daten)
}
