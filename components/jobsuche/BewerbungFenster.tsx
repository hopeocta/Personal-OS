'use client'

import { useState } from 'react'
import type { GmailStatus, JobOrt, JobVorlage, Unterlage } from '@/lib/types'
import { aussehen, Kachel } from './icons'
import { api } from './daten'
import { Unterlagen } from './Unterlagen'

type Stand = { art: 'laeuft' | 'ok' | 'fehler'; text: string }

/** Ein Entwurf, viele Praxen. Jede Praxis bekommt eine eigene Mail, niemand sieht andere Empfänger. */
export function BewerbungFenster({ praxen, gmail, vorlage, unterlagen, onVorlage, onBearbeiten, onNeuLaden, onZu }: {
  praxen: JobOrt[]
  gmail: GmailStatus
  vorlage: JobVorlage
  unterlagen: Unterlage[] | null
  onVorlage: (v: JobVorlage) => void
  onBearbeiten: (o: JobOrt) => void
  onNeuLaden: () => Promise<void>
  onZu: () => void
}) {
  const [anhaenge, setAnhaenge] = useState(() => (unterlagen ?? []).map((u) => u.name))
  const [wahl, setWahl] = useState<string[]>([])
  const [stand, setStand] = useState<Record<string, Stand>>({})
  const [sicher, setSicher] = useState(false)
  const [sendet, setSendet] = useState(false)
  const [gespeichert, setGespeichert] = useState('')
  const [fehler, setFehler] = useState('')

  const mitMail = praxen.filter((p) => p.email)
  const ohneMail = praxen.filter((p) => !p.email)
  const offen = mitMail.filter((p) => p.status === 'Offen' && stand[p.id]?.art !== 'ok')
  const ziele = mitMail.filter((p) => wahl.includes(p.id))
  const gesendet = Object.values(stand).filter((s) => s.art === 'ok').length
  const aendern = (v: JobVorlage) => { setGespeichert(''); setSicher(false); onVorlage(v) }

  async function speichern() {
    const r = await api('/api/jobs/vorlage', 'PUT', vorlage)
    setGespeichert(r.ok ? 'Entwurf gespeichert' : '')
    setFehler(r.ok ? '' : r.fehler)
  }

  async function senden(e: React.FormEvent) {
    e.preventDefault()
    setFehler('')
    if (!ziele.length) return setFehler('Wähl mindestens eine Praxis aus')
    if (!sicher) return setSicher(true)
    setSicher(false)
    setSendet(true)
    await speichern()
    const adressen = new Set<string>()
    for (const p of ziele) {
      const an = (p.email ?? '').trim().toLowerCase()
      const merke = (s: Stand) => setStand((alt) => ({ ...alt, [p.id]: s }))
      if (adressen.has(an)) { merke({ art: 'fehler', text: 'Gleiche Adresse wie eine andere Praxis, übersprungen' }); continue }
      adressen.add(an)
      merke({ art: 'laeuft', text: 'wird gesendet…' })
      const r = await api('/api/jobs/mail', 'POST', { an, betreff: vorlage.betreff, text: vorlage.text, anhaenge: [], unterlagen: anhaenge, praxis_id: p.id, antwort_auf: null })
      merke(r.ok ? { art: 'ok', text: 'gesendet' } : { art: 'fehler', text: r.fehler })
      // Gesendete abwählen, damit ein zweiter Klick niemanden doppelt anschreibt.
      if (r.ok) setWahl((w) => w.filter((id) => id !== p.id))
    }
    await onNeuLaden()
    setSendet(false)
  }

  return (
    <form className="g-fenster breit" onSubmit={senden} aria-busy={sendet} aria-label="Bewerbung an mehrere Praxen">
      <header>
        <h2>Bewerbung schreiben</h2>
        <button type="button" className="g-zu" onClick={onZu} disabled={sendet} aria-label="Fenster schließen">×</button>
      </header>
      <div className="g-fenster-inhalt"><fieldset className="g-sperre" disabled={sendet}>
        <label className="g-feld">
          Betreff
          <input required maxLength={300} value={vorlage.betreff} onChange={(e) => aendern({ ...vorlage, betreff: e.target.value })} onBlur={() => void speichern()} />
        </label>
        <label className="g-feld">
          Motivationsschreiben
          <textarea required rows={12} maxLength={20000} value={vorlage.text} placeholder={'Sehr geehrtes Praxisteam,\n\n…\n\nMit freundlichen Grüßen'} onChange={(e) => aendern({ ...vorlage, text: e.target.value })} onBlur={() => void speichern()} />
        </label>
        <p className="g-matt klein" role="status">{gespeichert || 'Der Entwurf speichert sich von selbst. Alle Praxen bekommen genau diesen Text, Absätze bleiben erhalten.'}</p>
        <section>
          <h3>Anhänge</h3>
          <Unterlagen liste={unterlagen} gewaehlt={anhaenge} verwalten onGewaehlt={(n) => { setSicher(false); setAnhaenge(n) }} onNeuLaden={onNeuLaden} />
        </section>
        <section>
          <h3>Empfänger</h3>
          <p className="g-matt klein">Jede Praxis bekommt eine eigene Mail. Keine sieht, dass du noch andere angeschrieben hast.</p>
          {offen.length > 1 && (
            <div className="g-reihe">
              <button type="button" className="g-knopf" onClick={() => { setSicher(false); setWahl(offen.map((p) => p.id)) }}>Alle offenen ({offen.length})</button>
              {wahl.length > 0 && <button type="button" className="g-knopf" onClick={() => { setSicher(false); setWahl([]) }}>Keine</button>}
            </div>
          )}
          <ul className="g-funde">
            {mitMail.map((p) => (
              <li key={p.id}>
                <label>
                  <input type="checkbox" checked={wahl.includes(p.id)} onChange={(e) => { setSicher(false); setWahl((w) => (e.target.checked ? [...w, p.id] : w.filter((id) => id !== p.id))) }} />
                  <Kachel a={aussehen(p)} />
                  <span><b>{p.name}</b><small>{p.email}</small></span>
                </label>
                <small className={stand[p.id]?.art === 'fehler' ? 'g-fehler' : stand[p.id]?.art === 'ok' ? 'g-gut' : ''}>{stand[p.id]?.text ?? (p.status === 'Offen' ? '' : p.status)}</small>
              </li>
            ))}
          </ul>
          {ohneMail.length > 0 && (
            <details className="g-ohne">
              <summary>{ohneMail.length} {ohneMail.length === 1 ? 'Praxis' : 'Praxen'} ohne E-Mail-Adresse</summary>
              {ohneMail.map((p) => <button key={p.id} type="button" className="g-zeile" onClick={() => onBearbeiten(p)}><span className="name">{p.name}</span><small>eintragen</small></button>)}
            </details>
          )}
        </section>
      </fieldset></div>
      <div className="g-fuss-text">
        {!gmail && <p className="g-fehler">Gmail ist noch nicht verbunden.</p>}
        {fehler && <p className="g-fehler" role="alert">{fehler}</p>}
        {sicher && <p role="alert">{ziele.length} {ziele.length === 1 ? 'Mail geht' : 'Mails gehen'} von {gmail?.email} raus, {anhaenge.length ? `mit ${anhaenge.join(', ')}` : <b>ohne Anhang</b>}. Das lässt sich nicht zurückholen.</p>}
        {!sicher && gesendet > 0 && !sendet && <p className="g-gut" role="status">{gesendet} gesendet</p>}
      </div>
      <footer>
        {sicher && <button type="button" className="g-knopf" onClick={() => setSicher(false)}>Abbrechen</button>}
        <button className="g-knopf pink" disabled={sendet || !gmail || !ziele.length}>
          {sendet ? 'Wird gesendet…' : sicher ? 'Ja, jetzt senden' : `An ${ziele.length} ${ziele.length === 1 ? 'Praxis' : 'Praxen'} senden`}
        </button>
      </footer>
    </form>
  )
}
