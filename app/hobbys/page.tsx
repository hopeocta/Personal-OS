import type { Metadata } from 'next'
import { HobbysSeite } from '@/components/hobbys/HobbysSeite'
import { ladeJobDaten } from '@/lib/jobsuche'

export const metadata: Metadata = { title: 'Hobbys' }
export const dynamic = 'force-dynamic'

export default async function HobbysPage() {
  const { orte } = await ladeJobDaten()
  return <HobbysSeite orte={orte.filter((o) => o.typ !== 'praxis' && o.typ !== 'minijob').map(({ id, name }) => ({ id, name }))} />
}
