'use client'

import { useState } from 'react'
import type { JobOrt, JobOrtTyp, JobRecherche, JobStatus } from '@/lib/types'
import { STATUS, api } from './daten'

export type Entwurf = Partial<JobOrt> & { typ: JobOrtTyp }

const lokal = (iso: string | null | undefined) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function OrtFenster({ start, versteckt, onAendern, onSetzen, onFertig, onGeloescht, onZu }: {
  start: Entwurf
  versteckt: boolean
  onAendern: (e: Entwurf) => void
  onSetzen: () => void
  onFertig: (o: JobOrt) => void
  onGeloescht: (id: string) => void
  onZu: () => void
}) {
  const e = start
  const [laedt, setLaedt] = useState<'' | 'suche' | 'recherche' | 'speichern' | 'loeschen'>('')
  const [fehler, setFehler] = useState('')
  const [sicher, setSicher] = useState(false)
  const [fund, setFund] = useState<{ text: string; quelle: string | null } | null>(null)
  const praxis = e.typ === 'praxis' || e.typ === 'minijob'
  const hatPunkt = typeof e.lat === 'number'

  const feld = (key: 'name' | 'adresse' | 'website' | 'email' | 'telefon' | 'ansprechpartner' | 'fahrtweg', label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="g-feld">
      {label}
      <input value={e[key] ?? ''} onChange={(ev) => onAendern({ ...e, [key]: ev.target.value })} {...extra} />
    </label>
  )

  async function suche() {
    setLaedt('suche')
    setFehler('')
    const r = await api<{ treffer: { lat: number; lng: number } | null }>(`/api/jobs/geocode?q=${encodeURIComponent(e.adresse ?? '')}${e.typ === 'ort' || e.typ === 'freund' || e.typ === 'markt' ? '&welt=1' : ''}`)
    setLaedt('')
    if (!r.ok) return setFehler(r.fehler)
    if (!r.daten.treffer) return setFehler('Adresse nicht gefunden. Setz den Punkt einfach selbst auf der Karte.')
    onAendern({ ...e, lat: r.daten.treffer.lat, lng: r.daten.treffer.lng })
  }

  async function recherche() {
    setLaedt('recherche')
    setFehler('')
    setFund(null)
    const r = await api<JobRecherche>('/api/jobs/recherche', 'POST', { name: e.name, adresse: e.adresse, website: e.website, lat: e.lat, lng: e.lng })
    setLaedt('')
    if (!r.ok) return setFehler(r.fehler)
    const { quelle, ...felder } = r.daten
    const gefunden = Object.entries(felder).filter(([, wert]) => wert)
    if (!gefunden.length) return setFehler('Nichts Sicheres gefunden. Trag die Daten von Hand ein.')
    // Nur leere Felder füllen, eigene Eingaben bleiben stehen.
    const neu = gefunden.filter(([key]) => !e[key as keyof typeof felder]?.trim())
    onAendern({ ...e, ...Object.fromEntries(neu), quelle, recherchiert_am: new Date().toISOString() })
    setFund({ text: `${neu.length} Felder ausgefüllt${felder.email || e.email ? '' : ', keine E-Mail gefunden'}. Prüf sie kurz und klick dann auf „Speichern“.`, quelle })
  }

  async function speichern(ev: React.FormEvent) {
    ev.preventDefault()
    setLaedt('speichern')
    setFehler('')
    const { id, ...felder } = e
    if (id) {
      const r = await api<JobOrt>(`/api/jobs/${id}`, 'PATCH', felder)
      setLaedt('')
      return r.ok ? onFertig(r.daten) : setFehler(r.fehler)
    }
    const r = await api<{ orte: JobOrt[] }>('/api/jobs', 'POST', { orte: [felder] })
    setLaedt('')
    if (!r.ok) return setFehler(r.fehler)
    onFertig(r.daten.orte[0])
  }

  async function loeschen() {
    if (!e.id) return
    if (!sicher) return setSicher(true)
    setLaedt('loeschen')
    const r = await api(`/api/jobs/${e.id}`, 'DELETE')
    setLaedt('')
    if (!r.ok) return setFehler(r.fehler)
    onGeloescht(e.id)
  }

  return (
    <form className="g-fenster" aria-busy={laedt !== ''} onSubmit={speichern} style={versteckt ? { display: 'none' } : undefined} aria-label="Ort bearbeiten">
      <header>
        <h2>{e.id ? e.name || 'Bearbeiten' : praxis ? 'Neue Praxis' : e.typ === 'zuhause' ? 'Zuhause' : e.typ === 'ort' ? 'Neuer Ort' : e.typ === 'freund' ? 'Neuer Freund' : e.typ === 'markt' ? 'Neuer Supermarkt' : 'Neues FitX'}</h2>
        <button type="button" className="g-zu" onClick={onZu} aria-label="Fenster schließen">×</button>
      </header>
      <div className="g-fenster-inhalt"><fieldset className="g-sperre" disabled={laedt === 'recherche'}>
        {feld('name', 'Name', { required: true, autoFocus: true })}
        {(e.typ === 'ort' || e.typ === 'freund' || e.typ === 'markt') && (
          <fieldset className="g-status">
            <legend>Symbol auf der Karte</legend>
            <button type="button" aria-pressed={e.typ === 'ort'} onClick={() => onAendern({ ...e, typ: 'ort' })}>Ort</button>
            <button type="button" aria-pressed={e.typ === 'freund'} onClick={() => onAendern({ ...e, typ: 'freund' })}>Freund</button>
            <button type="button" aria-pressed={e.typ === 'markt'} onClick={() => onAendern({ ...e, typ: 'markt' })}>Supermarkt</button>
          </fieldset>
        )}
        {feld('adresse', 'Adresse', { placeholder: 'Straße, PLZ, Ort' })}
        <div className="g-reihe">
          <button type="button" className="g-knopf" onClick={suche} disabled={!e.adresse?.trim() || laedt !== ''}>
            {laedt === 'suche' ? 'Suche läuft…' : 'Adresse suchen'}
          </button>
          <button type="button" className="g-knopf" onClick={onSetzen}>Auf Karte setzen</button>
          <span className={hatPunkt ? 'g-gut' : 'g-matt'}>{hatPunkt ? 'Punkt gesetzt' : 'Noch kein Punkt'}</span>
        </div>
        <p className="g-matt klein">„Adresse suchen“ schickt die Adresse an OpenStreetMap. „Auf Karte setzen“ bleibt bei dir.</p>

        {praxis && (
          <>
            <div className="g-reihe">
              <button type="button" className="g-knopf pink" onClick={recherche} disabled={!e.name?.trim() || laedt !== ''}>
                {laedt === 'recherche' ? 'Claude recherchiert…' : 'Infos recherchieren'}
              </button>
              {laedt === 'recherche' && <span className="g-matt" role="status">Dauert meist 5 bis 20 Sekunden.</span>}
            </div>
            {fehler && <p className="g-fehler" role="alert">{fehler}</p>}
            {fund && (
              <p role="status">
                {fund.text} {fund.quelle && <a className="g-link" href={fund.quelle} target="_blank" rel="noreferrer">Quelle ansehen</a>}
              </p>
            )}
            <fieldset className="g-status">
              <legend>Status</legend>
              {STATUS.map((s: JobStatus) => (
                <button key={s} type="button" aria-pressed={(e.status ?? 'Offen') === s} onClick={() => onAendern({ ...e, status: s })}>{s}</button>
              ))}
            </fieldset>
            <div className="g-zwei">
              {feld('email', 'E-Mail', { type: 'email', placeholder: 'praxis@beispiel.de' })}
              {feld('telefon', 'Telefon', { type: 'tel' })}
              {feld('ansprechpartner', 'Ansprechpartner')}
              {feld('website', 'Website')}
              {feld('fahrtweg', 'Fahrtweg (Notiz)', { placeholder: 'z. B. 35 min mit der S-Bahn' })}
              <label className="g-feld">
                Interview
                <input type="datetime-local" value={lokal(e.interview_am)} onChange={(ev) => onAendern({ ...e, interview_am: ev.target.value ? new Date(ev.target.value).toISOString() : null })} />
              </label>
            </div>
            <label className="g-feld">
              Leistungen
              <textarea rows={3} value={e.leistungen ?? ''} onChange={(ev) => onAendern({ ...e, leistungen: ev.target.value })} placeholder="Implantologie, Kinderzahnheilkunde, Prothetik" />
            </label>
            <label className="g-feld">
              Öffnungszeiten
              <textarea rows={3} value={e.oeffnungszeiten ?? ''} onChange={(ev) => onAendern({ ...e, oeffnungszeiten: ev.target.value })} placeholder="Mo bis Do 8:00-18:00" />
            </label>
            <label className="g-feld">
              Notizen
              <textarea rows={3} value={e.notizen ?? ''} onChange={(ev) => onAendern({ ...e, notizen: ev.target.value })} />
            </label>
          </>
        )}
        {fehler && !praxis && <p className="g-fehler" role="alert">{fehler}</p>}
      </fieldset></div>
      <footer>
        {e.id && (
          <button type="button" className="g-knopf rot" onClick={loeschen} disabled={laedt !== ''}>
            {laedt === 'loeschen' ? 'Löscht…' : sicher ? 'Wirklich löschen' : 'Löschen'}
          </button>
        )}
        <button className="g-knopf pink" disabled={laedt !== ''}>{laedt === 'speichern' ? 'Speichert…' : 'Speichern'}</button>
      </footer>
    </form>
  )
}
