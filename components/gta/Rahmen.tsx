'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import '@/components/jobsuche/jobsuche.css'
import './gta.css'

/** Die Reiter oben, auf der Karte und in jedem Bereich gleich. */
const BEREICHE: [string, string][] = [
  ['Karte', '/'], ['Sport', '/sport'], ['Finanzen', '/finanzen'], ['Hobbys', '/hobbys'], ['Kalender', '/kalender'], ['Wissen', '/wissen'],
]

const UNTERSEITEN = {
  sport: [['Übersicht', '/sport'], ['Training', '/sport/plan'], ['Analyse', '/sport/analyse']],
  hobbys: [['Projekte', '/hobbys'], ['Kochen', '/hobbys/kochen'], ['Sounds', '/hobbys/sounds']],
} as const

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
    <div className="g-oben">
      <time>{uhr}</time>
      <nav aria-label="Bereiche">
        {BEREICHE.map(([t, href]) => <Link key={href} href={href === '/' ? '/?desktop=1' : href} aria-current={hier(href) ? 'page' : undefined}>{t}</Link>)}
      </nav>
      <span />
    </div>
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

