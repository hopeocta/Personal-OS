import type { Metadata } from 'next'
import { WissenSeite } from '@/components/gta/WissenSeite'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import type { LiteraturEntry } from '@/lib/types'

export const metadata: Metadata = { title: 'Wissen' }
export const dynamic = 'force-dynamic'

export default async function WissenPage() {
  const { data, error } = await supabaseAdmin
    .from('literatur_entries')
    .select('id, kw, jahr, title, summary, sections_de, source_url, source_name, category, tags, created_at')
    .eq('user_id', 'me')
    .order('jahr', { ascending: false })
    .order('kw', { ascending: false })
    .limit(60)
  if (error) console.error('[wissen] Literatur:', error)
  const alle = (data ?? []) as LiteraturEntry[]
  const [kw, jahr] = [alle[0]?.kw ?? 0, alle[0]?.jahr ?? 0]
  return <WissenSeite literatur={alle.filter((e) => e.kw === kw && e.jahr === jahr)} kw={kw} jahr={jahr} />
}
