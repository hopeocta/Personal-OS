import type { Metadata } from 'next'
import { FinanzenSeite } from '@/components/gta/FinanzenSeite'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import type { MarktSignal } from '@/lib/types'

export const metadata: Metadata = { title: 'Finanzen' }
export const dynamic = 'force-dynamic'

export default async function FinanzenPage() {
  const { data, error } = await supabaseAdmin
    .from('market_investment_signals')
    .select('id, signal_id, date, ticker, company, tier, confidence, status, entry_price, delta_pct, thesis, main_risk, review_date')
    .not('status', 'eq', 'Closed')
    .order('date', { ascending: false })
    .limit(50)
  if (error) console.error('[finanzen] Signale:', error)
  return <FinanzenSeite signale={(data ?? []) as MarktSignal[]} />
}
