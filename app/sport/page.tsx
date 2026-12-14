import type { Metadata } from 'next'
import { SportSeite } from '@/components/gta/SportSeite'
import { ladeJobDaten } from '@/lib/jobsuche'

export const metadata: Metadata = { title: 'Sport' }
export const dynamic = 'force-dynamic'

export default async function SportPage() {
  const { orte } = await ladeJobDaten()
  return <SportSeite orte={orte.filter((o) => o.typ === 'fitx' || o.typ === 'zuhause')} />
}
