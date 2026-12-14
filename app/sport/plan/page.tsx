import type { Metadata } from 'next'
import { Seite } from '@/components/gta/Rahmen'
import { AthletenUbersicht } from '@/components/dashboard/AthletenUbersicht'
import { StrengthLogger } from '@/components/dashboard/StrengthLogger'
import { Training7Days } from '@/components/dashboard/Training7Days'
import { TrainingNext7 } from '@/components/dashboard/TrainingNext7'
import { TrainingWeekLive } from '@/components/dashboard/TrainingWeekLive'
import { TriathlonHistory } from '@/components/dashboard/TriathlonHistory'
import { berlinDateKey } from '@/lib/berlinDate'

export const metadata: Metadata = { title: 'Training' }
export const dynamic = 'force-dynamic'

export default function TrainingPage() {
  return (
    <Seite titel="Training" unter="sport" text="Krafteinheiten eintragen, Woche verfolgen, Plan der nächsten Tage.">
      <div className="g-raster">
        <div className="g-alt g-stapel"><StrengthLogger today={berlinDateKey()} /><AthletenUbersicht /></div>
        <div className="g-alt g-stapel"><TrainingWeekLive /><Training7Days /></div>
        <div className="g-alt g-stapel"><TrainingNext7 /><TriathlonHistory /></div>
      </div>
    </Seite>
  )
}
