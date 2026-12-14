'use client'

import type { JobOrt, JobStatus } from '@/lib/types'
import { aussehen, Kachel } from './icons'
import { STATUS } from './daten'
import type { Route } from './JobKarte'
import type { Art, Weg } from './wege'

const WEGE: [Art, string][] = [['car', 'Auto'], ['bike', 'Fahrrad']]

/** Alles zu einer Praxis zum Lesen. Geändert wird im Bearbeiten-Fenster. */
export function PraxisInfo({ praxis: p, termine, mails, wege, route, hatZuhause, wegOk, onWegErlauben, onZuhause, onRoute, onStatus, onMail, onBearbeiten, onZu }: {
  praxis: JobOrt
  termine: string[]
  mails: number
  wege: Partial<Record<Art, Weg>>
  route: Route
  hatZuhause: boolean
  wegOk: boolean
  onWegErlauben: () => void
  onZuhause: () => void
  onRoute: (art: Art) => void
  onStatus: (s: JobStatus) => void
  onMail: () => void
  onBearbeiten: () => void
  onZu: () => void
}) {
  const link = p.website && /^https?:\/\//i.test(p.website) ? p.website : null
  const feld = (titel: string, wert: React.ReactNode) => <div><dt>{titel}</dt><dd>{wert || <span className="g-matt">Noch nicht eingetragen</span>}</dd></div>

  return (
    <aside className="g-fenster g-praxis" aria-label={`Infos zu ${p.name}`}>
      <header>
        <Kachel a={aussehen(p)} />
        <h2>{p.name}</h2>
        <button type="button" className="g-zu" onClick={onZu} aria-label="Fenster schließen">×</button>
      </header>
      <div className="g-fenster-inhalt">
        <div className="g-status" role="group" aria-label="Status">
          {STATUS.map((s) => <button key={s} type="button" aria-pressed={p.status === s} onClick={() => onStatus(s)}>{s}</button>)}
        </div>
        <section>
          <h3>Fahrtweg von Zuhause</h3>
          {p.lat === null ? <p className="g-matt">Die Praxis hat noch keinen Punkt auf der Karte.</p>
            : !hatZuhause ? <button type="button" className="g-knopf" onClick={onZuhause}>Zuhause eintragen</button>
            : !wegOk ? <button type="button" className="g-knopf" onClick={onWegErlauben}>Fahrzeiten anzeigen</button>
            : (
              <div className="g-zwei">
                {WEGE.map(([art, name]) => {
                  const w = wege[art]
                  return (
                    <button key={art} type="button" className="g-weg-knopf" aria-pressed={route?.art === art} onClick={() => onRoute(art)}>
                      <b>{w ? `${w.minuten} min` : '…'}</b>
                      <span>{name}{w && `, ${w.km.toLocaleString('de-DE')} km`}</span>
                      <small>{route?.art === art ? 'Route ausblenden' : 'Route zeigen'}</small>
                    </button>
                  )
                })}
              </div>
            )}
          {p.fahrtweg && <p>{p.fahrtweg}</p>}
        </section>
        {!p.recherchiert_am && !p.leistungen && (
          <p className="g-hinweis">Zu dieser Praxis sind noch keine Infos da. Klick unten auf „Bearbeiten“ und dann auf „Infos recherchieren“.</p>
        )}
        <dl>
          {feld('Leistungen', p.leistungen)}
          {feld('Öffnungszeiten', p.oeffnungszeiten)}
          {feld('Ansprechpartner', p.ansprechpartner)}
          {feld('E-Mail', p.email)}
          {feld('Telefon', p.telefon && <a className="g-link" href={`tel:${p.telefon.replace(/[^\d+]/g, '')}`}>{p.telefon}</a>)}
          {feld('Adresse', p.adresse)}
          {feld('Website', link ? <a className="g-link" href={link} target="_blank" rel="noreferrer">{link.replace(/^https?:\/\/(www\.)?|\/$/g, '')}</a> : p.website)}
          {p.interview_am && feld('Interview', new Date(p.interview_am).toLocaleString('de-DE', { dateStyle: 'full', timeStyle: 'short' }))}
          {termine.length > 0 && feld('Termine', termine.join('\n'))}
          {p.notizen && feld('Notizen', p.notizen)}
        </dl>
        {p.recherchiert_am && (
          <p className="g-matt klein">
            Recherchiert am {new Date(p.recherchiert_am).toLocaleDateString('de-DE')}
            {p.quelle && /^https?:\/\//i.test(p.quelle) && <>, <a className="g-link" href={p.quelle} target="_blank" rel="noreferrer">Quelle ansehen</a></>}
          </p>
        )}
      </div>
      <footer>
        <button type="button" className="g-knopf" onClick={onBearbeiten}>Bearbeiten</button>
        <button type="button" className="g-knopf pink" onClick={onMail}>{mails ? `Nachrichten (${mails})` : 'Mail schreiben'}</button>
      </footer>
    </aside>
  )
}
