import { Kraft } from '@/components/gta/Kraft'
import { Erholung } from '@/components/jobsuche/Erholung'
import { MCard } from '@/components/mobile/MCard'
import { MLetztesTraining } from '@/components/mobile/MLetztesTraining'
import { MNextTraining } from '@/components/mobile/MNextTraining'
import { MTagesquests, MTermine } from '@/components/mobile/MStart'
import { localDateKey } from '@/lib/dateUtils'
import { istKrafttag } from '@/lib/trainingCalendar'

export const dynamic = 'force-dynamic'

/** Startseite am Handy: nur was heute zählt. Alles andere liegt in den Bereichen unter „Mehr“. */
export default function MobileStart() {
  const heute = localDateKey()
  const krafttag = istKrafttag(heute)
  const teil = (o: Intl.DateTimeFormatOptions) => new Date(`${heute}T12:00:00`).toLocaleDateString('de-DE', o)
  return (
    <>
      <h1>{teil({ weekday: 'long' })}<small>{teil({ day: 'numeric', month: 'long' })}{krafttag && ', Krafttag'}</small></h1>
      <MTermine />
      <MTagesquests />
      <section className="g-kasten" style={{ '--f': '#3fe0c5' } as React.CSSProperties}><Erholung /></section>
      <MCard label="Kraft eintragen" zu={!krafttag} farbe="#8be3a0"><Kraft ohneTitel /></MCard>
      <MNextTraining />
      <MLetztesTraining />
    </>
  )
}
