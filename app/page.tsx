import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Jobsuche } from '@/components/jobsuche/Jobsuche'
import { ladeJobDaten } from '@/lib/jobsuche'

export const metadata: Metadata = { title: 'Personal OS' }

/** Startseite ist die Karte. Handys landen auf der Mobile-App, die Karte bleibt dort unter /jobsuche. */
export default async function Home({ searchParams }: { searchParams: Promise<{ desktop?: string }> }) {
  const { desktop } = await searchParams
  if (!desktop) {
    const ua = (await headers()).get('user-agent') ?? ''
    if (/iPhone|Android.*Mobile|Windows Phone|iPod/i.test(ua)) redirect('/m')
  }
  return <Jobsuche start={await ladeJobDaten()} />
}
