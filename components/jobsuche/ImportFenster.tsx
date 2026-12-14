'use client'

import { useState } from 'react'
import { leseExport, type Fundort } from '@/lib/takeout'
import type { JobOrt, JobOrtTyp } from '@/lib/types'
import { api } from './daten'

const warte = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function ImportFenster({ vorhanden, onFertig, onZu }: {
  vorhanden: JobOrt[]
  onFertig: (meldung: string) => void
  onZu: () => void
}) {
  const [funde, setFunde] = useState<Fundort[] | null>(null)
  const [schritt, setSchritt] = useState('')
  const [fehler, setFehler] = useState('')
  const hatZuhause = vorhanden.some((o) => o.typ === 'zuhause')
  const bekannt = new Set(vorhanden.map((o) => o.google_url))
  const auswahl = funde?.filter((f) => f.gewaehlt) ?? []

  async function lesen(dateien: File[]) {
    if (!dateien.length) return
    setFehler('')
    setSchritt('Datei wird gelesen…')
    try {
      const alle = await leseExport(dateien)
      const neu = alle
        .filter((f) => !bekannt.has(f.google_url))
        .map((f) => (f.typ === 'zuhause' && hatZuhause ? { ...f, gewaehlt: false } : f))
      setFunde(neu)
      if (!alle.length) setFehler('In der Datei habe ich keine Orte gefunden.')
      else if (!neu.length) setFehler('Alle Orte aus dieser Datei sind schon importiert.')
    } catch (err) {
      console.error('[import]', err)
      setFehler('Die Datei ließ sich nicht lesen.')
    }
    setSchritt('')
  }

  const aendern = (url: string, neu: Partial<Fundort>) =>
    setFunde((alt) => alt?.map((f) => (f.google_url === url ? { ...f, ...neu } : f)) ?? null)

  async function importieren() {
    setFehler('')
    if (auswahl.filter((f) => f.typ === 'zuhause').length + Number(hatZuhause) > 1) {
      return setFehler('Es kann nur ein Zuhause geben.')
    }
    const fertig: Fundort[] = []
    let ohne = 0
    for (const [i, fund] of auswahl.entries()) {
      const f = { ...fund }
      // Adresse von Zuhause nie ungefragt nach außen schicken.
      if (f.lat === null && f.typ !== 'zuhause') {
        setSchritt(`Standort suchen: ${i + 1} von ${auswahl.length}`)
        const r = await api<{ treffer: { lat: number; lng: number; adresse: string } | null }>(`/api/jobs/geocode?q=${encodeURIComponent(f.adresse ?? f.name)}`)
        if (r.ok && r.daten.treffer) {
          f.lat = r.daten.treffer.lat
          f.lng = r.daten.treffer.lng
          f.adresse ??= r.daten.treffer.adresse
        }
        await warte(1100) // OpenStreetMap erlaubt eine Anfrage pro Sekunde
      }
      if (f.lat === null) ohne++
      fertig.push(f)
    }
    setSchritt('Wird gespeichert…')
    const r = await api<{ orte: JobOrt[] }>('/api/jobs', 'POST', { orte: fertig })
    setSchritt('')
    if (!r.ok) return setFehler(r.fehler)
    onFertig(`${r.daten.orte.length} Orte importiert${ohne ? `, ${ohne} ohne Standort` : ''}`)
  }

  return (
    <section className="g-fenster breit" aria-label="Import aus Google Maps">
      <header>
        <h2>Aus Google Maps importieren</h2>
        <button type="button" className="g-zu" onClick={onZu} aria-label="Fenster schließen">×</button>
      </header>
      <div className="g-fenster-inhalt">
        {!funde?.length ? (
          <>
            <ol className="g-schritte">
              <li><a href="https://takeout.google.com/" target="_blank" rel="noreferrer">Google Takeout</a> mit dem Konto öffnen, in dem du die Praxen markiert hast.</li>
              <li>Auf „Auswahl aufheben“ klicken, dann nur „Gespeichert“ und „Maps (Meine Orte)“ anhaken.</li>
              <li>Export erstellen. Google schickt dir eine Mail mit dem Download.</li>
              <li>Die ZIP-Datei hier auswählen.</li>
            </ol>
            <label className="g-datei">
              Datei auswählen
              <input type="file" multiple accept=".zip,.json,.geojson,.csv,.kml,.kmz" onChange={(e) => lesen([...(e.target.files ?? [])])} />
            </label>
          </>
        ) : (
          <>
            <p>{funde.length} neue Orte gefunden. Was nach Zahnarzt klingt, ist schon angehakt.</p>
            <ul className="g-funde">
              {funde.map((f) => (
                <li key={f.google_url}>
                  <label>
                    <input type="checkbox" checked={f.gewaehlt} onChange={(e) => aendern(f.google_url, { gewaehlt: e.target.checked })} />
                    <span><b>{f.name}</b><small>{f.adresse ?? (f.lat === null ? 'Standort wird gesucht' : 'Standort vorhanden')}</small></span>
                  </label>
                  <select aria-label={`Art von ${f.name}`} value={f.typ} onChange={(e) => aendern(f.google_url, { typ: e.target.value as JobOrtTyp })}>
                    <option value="praxis">Praxis</option>
                    <option value="fitx">FitX</option>
                    <option value="zuhause">Zuhause</option>
                  </select>
                </li>
              ))}
            </ul>
          </>
        )}
        {schritt && <p role="status">{schritt}</p>}
        {fehler && <p className="g-fehler" role="alert">{fehler}</p>}
      </div>
      {!!funde?.length && (
        <footer>
          <button type="button" className="g-knopf pink" disabled={!auswahl.length || !!schritt} onClick={importieren}>{auswahl.length} importieren</button>
        </footer>
      )}
    </section>
  )
}
