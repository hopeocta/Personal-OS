import type { Metadata } from 'next'
import { KochenSeite } from '@/components/hobbys/KochenSeite'

export const metadata: Metadata = { title: 'Kochen' }
export const dynamic = 'force-dynamic' // enthält das heutige Datum

export default function KochenPage() {
  return <KochenSeite />
}
