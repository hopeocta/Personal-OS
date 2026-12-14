import type { Metadata } from 'next'
import { KalenderSeite } from '@/components/gta/KalenderSeite'
import { ladeJobDaten } from '@/lib/jobsuche'

export const metadata: Metadata = { title: 'Kalender' }
export const dynamic = 'force-dynamic'

export default async function KalenderPage() {
  const { orte } = await ladeJobDaten()
  return <KalenderSeite orte={orte} />
}
