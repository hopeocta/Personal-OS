'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Icon, type IconName } from '@/components/jobsuche/icons'
import '@/components/jobsuche/jobsuche.css'
import './gta.css'

/** Die Reiter oben, auf der Karte und in jedem Bereich gleich. */
const BEREICHE: [string, string][] = [
  ['Karte', '/'], ['Sport', '/sport'], ['Finanzen', '/finanzen'], ['Hobbys', '/hobbys'], ['Kalender', '/kalender'], ['Wissen', '/wissen'],
]

const UNTERSEITEN = {
  sport: [['Übersicht', '/sport'], ['Training', '/sport/plan'], ['Analyse', '/sport/analyse']],
  hobbys: [['Projekte', '/hobbys'], ['Kochen', '/hobbys/kochen']],
} as const

const LEISTE: [string, string, IconName][] = [['Start', '/m', 'haus'], ['Karte', '/?desktop=1', 'nadel'], ['Erfassen', '/m/erfassen', 'plus'], ['Hermes', '/m/hermes', 'blase']]

/** Die Leiste unten am Handy, auf jeder Seite gleich. „Mehr“ öffnet die übrigen Bereiche. */
export function HandyLeiste() {
  const pfad = usePathname()
  const [mehr, setMehr] = useState(false)
  const bereiche = BEREICHE.filter(([, href]) => href !== '/')
  const imBereich = bereiche.some(([, href]) => pfad.startsWith(href))
  const hier = (href: string) => (href === '/?desktop=1' ? pfad === '/' || pfad === '/jobsuche' : pfad === href)
  return (
    <div className="g-leiste">
      {mehr && (
        <nav className="g-mehr" aria-label="Bereiche">
          {bereiche.map(([t, href]) => <Link key={href} href={href} aria-current={pfad.startsWith(href) ? 'page' : undefined} onClick={() => setMehr(false)}>{t}</Link>)}
        </nav>
      )}
      <nav aria-label="Hauptmenü">
        {LEISTE.map(([t, href, icon]) => <Link key={href} href={href} aria-current={!mehr && hier(href) ? 'page' : undefined} onClick={() => setMehr(false)}><Icon name={icon} />{t}</Link>)}
        <button type="button" aria-expanded={mehr} className={mehr || imBereich ? 'an' : undefined} onClick={() => setMehr((m) => !m)}><Icon name="kacheln" />Mehr</button>
      </nav>
    </div>
  )
}

export function Kopf() {
  const pfad = usePathname()
  const [uhr, setUhr] = useState('')
  useEffect(() => {
    const tick = () => setUhr(new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }))
    tick()
    const id = setInterval(tick, 20_000)
    return () => clearInterval(id)
  }, [])
  // Die Karte liegt auf / und für Handys auf /jobsuche.
  const hier = (href: string) => (href === '/' ? pfad === '/' || pfad === '/jobsuche' : pfad === href || pfad.startsWith(`${href}/`))
  return (
    <>
    <div className="g-oben">
      <time>{uhr}</time>
      <nav aria-label="Bereiche">
        {BEREICHE.map(([t, href]) => <Link key={href} href={href === '/' ? '/?desktop=1' : href} aria-current={hier(href) ? 'page' : undefined}>{t}</Link>)}
      </nav>
      <span />
    </div>
    <HandyLeiste />
    </>
  )
}

/** Seite eines Bereichs: Reiter, große Überschrift, Unterseiten, Inhalt. */
export function Seite({ titel, text, unter, children }: {
  titel: string
  text?: React.ReactNode
  unter?: keyof typeof UNTERSEITEN
  children: React.ReactNode
}) {
  const pfad = usePathname()
  return (
    <div className="gta g-seite">
      <Kopf />
      <main>
        <header className="g-kopfzeile">
          <div><h1>{titel}</h1>{text && <p>{text}</p>}</div>
          {unter && <nav className="g-unter" aria-label={titel}>{UNTERSEITEN[unter].map(([t, href]) => <Link key={href} href={href} aria-current={pfad === href ? 'page' : undefined}>{t}</Link>)}</nav>}
        </header>
        {children}
      </main>
    </div>
  )
}

