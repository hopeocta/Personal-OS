import type { Metadata } from 'next'
import { Jobsuche } from '@/components/jobsuche/Jobsuche'
import { ladeJobDaten } from '@/lib/jobsuche'

export const metadata: Metadata = { title: 'Jobsuche' }
export const dynamic = 'force-dynamic'

export default async function JobsuchePage() {
  return <Jobsuche start={await ladeJobDaten()} />
}
