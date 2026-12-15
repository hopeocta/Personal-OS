'use client'

import { useState } from 'react'
import type { JobOrt, Wiederholung } from '@/lib/types'
import { api } from './daten'
import { wochentag, type TerminEntwurf } from './woche'

const WIEDERHOLUNGEN: [Wiederholung, string][] = [
  ['', 'Einmalig'], ['taeglich', 'Jeden Tag'], ['werktags', 'Montag bis Freitag'],
  ['woechentlich', 'Jede Woche'], ['zweiwoechentlich', 'Alle zwei Wochen'], ['monatlich', 'Jeden Monat'],
]
const GRUPPEN: [JobOrt['typ'], string][] = [['zuhause', 'Zuhause'], ['freund', 'Freunde'], ['ort', 'Eigene Orte'], ['markt', 'Supermärkte'], ['fitx', 'FitX'], ['praxis', 'Praxen'], ['minijob', 'Minijob']]

export function TerminFenster({ entwurf: e, orte, onAendern, onNeuerOrt, onFertig, onZu }: {
  entwurf: TerminEntwurf
  orte: JobOrt[]
  onAendern: (e: TerminEntwurf) => void
  onNeuerOrt?: () => void // nur auf der Karte
  onFertig: (text: string, tag: string | null) => void
  onZu: () => void
}) {
  const [laedt, setLaedt] = useState<'' | 'speichern' | 'loeschen'>('')
  const [fehler, setFehler] = useState('')
  const [sicher, setSicher] = useState(false)
  const ganztags = e.von === null
  const serie = !!e.serie
  const url = `/api/termine/${encodeURIComponent((serie ? e.serieId : e.id) ?? '')}`

  function waehleOrt(id: string) {
    const o = orte.find((x) => x.id === id)
    // Von Zuhause geht nur das Wort in den Kalender, nicht die Adresse.
    onAendern({ ...e, ortId: o?.id ?? null, ort: !o ? null : o.typ === 'zuhause' ? 'Zuhause' : o.adresse ? `${o.name}, ${o.adresse}` : o.name })
  }

  async function speichern(ev: React.FormEvent) {
    ev.preventDefault()
    setLaedt('speichern')
    setFehler('')
    const { id } = e
    const r = id ? await api(`${url}${serie ? '?serie=1' : ''}`, 'PATCH', e) : await api('/api/termine', 'POST', e)
    setLaedt('')
    if (!r.ok) return setFehler(r.fehler)
    onFertig('Termin gespeichert', serie ? null : e.tag)
  }

  async function loeschen() {
    if (!sicher) return setSicher(true)
    setLaedt('loeschen')
    setFehler('')
    const r = await api(url, 'DELETE')
    setLaedt('')
    setSicher(false)
    if (!r.ok) return setFehler(r.fehler)
    onFertig(serie ? 'Ganze Serie gelöscht' : 'Termin gelöscht', null)
  }

  return (
    <form className="g-fenster" aria-busy={laedt !== ''} onSubmit={speichern} aria-label="Termin bearbeiten">
      <header>
        <h2>{e.id ? 'Termin ändern' : 'Neuer Termin'}</h2>
        <button type="button" className="g-zu" onClick={onZu} aria-label="Fenster schließen">×</button>
      </header>
      <div className="g-fenster-inhalt">
        {e.serieId && (
          <fieldset className="g-status">
            <legend>Dieser Termin gehört zu einer Serie</legend>
            {[false, true].map((s) => (
              <button key={String(s)} type="button" aria-pressed={serie === s} onClick={() => { setSicher(false); onAendern({ ...e, serie: s }) }}>
                {s ? 'Ganze Serie' : 'Nur dieser'}
              </button>
            ))}
          </fieldset>
        )}
        <label className="g-feld">
          Titel
          <input value={e.titel} required autoFocus maxLength={300} placeholder="z. B. Gym" onChange={(ev) => onAendern({ ...e, titel: ev.target.value })} />
        </label>
        <label className="g-feld">
          Datum {e.tag && `(${wochentag(e.tag)})`}
          <input type="date" required value={e.tag} disabled={serie} onChange={(ev) => onAendern({ ...e, tag: ev.target.value })} />
        </label>
        {serie && <p className="g-matt klein">Bei der ganzen Serie bleibt der Wochentag. Uhrzeit, Titel und Ort ändern sich für alle Termine.</p>}
        <label className="g-haken">
          <input type="checkbox" checked={ganztags} disabled={serie} onChange={(ev) => onAendern({ ...e, von: ev.target.checked ? null : '09:00', bis: ev.target.checked ? null : '10:00' })} />
          Ganztägig
        </label>
        {!ganztags && (
          <div className="g-zwei">
            <label className="g-feld">Beginn<input type="time" required value={e.von ?? ''} onChange={(ev) => onAendern({ ...e, von: ev.target.value })} /></label>
            <label className="g-feld">Ende<input type="time" required value={e.bis ?? ''} onChange={(ev) => onAendern({ ...e, bis: ev.target.value })} /></label>
          </div>
        )}
        <label className="g-feld">
          Ort
          <select value={e.ortId ?? ''} onChange={(ev) => waehleOrt(ev.target.value)}>
            <option value="">{!e.ortId && e.ort ? `Nur im Kalender: ${e.ort}` : 'Kein Ort'}</option>
            {GRUPPEN.map(([typ, titel]) => {
              const liste = orte.filter((o) => o.typ === typ)
              return liste.length > 0 && <optgroup key={typ} label={titel}>{liste.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</optgroup>
            })}
          </select>
        </label>
        {onNeuerOrt && <div className="g-reihe"><button type="button" className="g-knopf" onClick={onNeuerOrt}>Neuer Ort</button></div>}
        {!e.id && (
          <div className="g-zwei">
            <label className="g-feld">
              Wiederholen
              <select value={e.wiederholung} onChange={(ev) => onAendern({ ...e, wiederholung: ev.target.value as Wiederholung, serieBis: ev.target.value ? e.serieBis : null })}>
                {WIEDERHOLUNGEN.map(([w, text]) => <option key={w} value={w}>{text}</option>)}
              </select>
            </label>
            {e.wiederholung && (
              <label className="g-feld">Bis (leer = ohne Ende)<input type="date" min={e.tag} value={e.serieBis ?? ''} onChange={(ev) => onAendern({ ...e, serieBis: ev.target.value || null })} /></label>
            )}
          </div>
        )}
        <label className="g-haken">
          <input type="checkbox" checked={e.wichtig} onChange={(ev) => onAendern({ ...e, wichtig: ev.target.checked })} />
          Wichtig (größerer Punkt auf der Karte)
        </label>
        <label className="g-feld">
          Notiz
          <textarea rows={3} value={e.notiz ?? ''} onChange={(ev) => onAendern({ ...e, notiz: ev.target.value })} />
        </label>
        {fehler && <p className="g-fehler" role="alert">{fehler}</p>}
      </div>
      <footer>
        {e.id && (
          <button type="button" className="g-knopf rot" onClick={loeschen} disabled={laedt !== ''}>
            {laedt === 'loeschen' ? 'Löscht…' : sicher ? (serie ? 'Wirklich alle löschen' : 'Wirklich löschen') : 'Löschen'}
          </button>
        )}
        <button className="g-knopf pink" disabled={laedt !== ''}>{laedt === 'speichern' ? 'Speichert…' : 'Speichern'}</button>
      </footer>
    </form>
  )
}
