'use client'

import { useCallback, useEffect, useState } from 'react'
import { localDateKey } from '@/lib/dateUtils'
import type { HeuteDaten } from '@/lib/types'
import { api } from './daten'

const datum = (tag: string) => `${tag.slice(8, 10)}.${tag.slice(5, 7)}.`

/** Schlaf und Erholung aus Garmin, dazu die Wochen-Zusammenfassung auf Klick. */
export function Erholung() {
  const [daten, setDaten] = useState<HeuteDaten | null>(null)
  const [fehler, setFehler] = useState('')
  const [rueckblick, setRueckblick] = useState('')
  const [laedt, setLaedt] = useState(false)

  const laden = useCallback(async () => {
    const r = await api<HeuteDaten>('/api/heute')
    if (r.ok) setDaten(r.daten)
    setFehler(r.ok ? '' : r.fehler)
  }, [])
  useEffect(() => {
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [laden])

  async function zusammenfassen() {
    setLaedt(true)
    const r = await api<{ summary: string }>('/api/briefing/week')
    setLaedt(false)
    setRueckblick(r.ok ? r.daten.summary : 'Die Zusammenfassung hat nicht geklappt. Versuch es später nochmal.')
  }

  const s = daten?.schlaf
  const score = s?.sleep_score ?? null
  const farbe = score === null ? 'var(--matt)' : score >= 80 ? 'var(--cash)' : score >= 60 ? 'var(--gelb)' : 'var(--rot)'
  const werte: [string, string][] = !daten ? [] : [
    ['Schlaf', s?.total_sleep_min ? `${Math.floor(s.total_sleep_min / 60)} h ${s.total_sleep_min % 60} min` : '–'],
    ['Tiefschlaf', s?.total_sleep_min && s.deep_sleep_min ? `${Math.round((s.deep_sleep_min / s.total_sleep_min) * 100)} %` : '–'],
    ['HRV', s?.hrv_nightly ? `${s.hrv_nightly} ms` : '–'],
    ['Body Battery', daten.batterie?.morning_score?.toString() ?? '–'],
    ['Belastung (ACWR)', daten.belastung?.acwr != null ? daten.belastung.acwr.toLocaleString('de-DE', { maximumFractionDigits: 2 }) : '–'],
  ]
  return (
    <div>
      <h2>Erholung {s && s.date !== localDateKey() && <span>Stand {datum(s.date)}</span>}</h2>
      {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
      {!daten && !fehler && <p className="g-matt g-tagesquest">Wird geladen…</p>}
      {daten && !s && <p className="g-matt g-tagesquest">Noch keine Schlafdaten von Garmin.</p>}
      {daten && (
        <div className="g-erholung">
          {score !== null && <div style={{ color: farbe }}><b>{score}</b><small>Schlafwert</small></div>}
          <dl>{werte.map(([name, wert]) => <div key={name}><dt>{name}</dt><dd>{wert}</dd></div>)}</dl>
        </div>
      )}
      {rueckblick
        ? <p className="g-rueckblick">{rueckblick}</p>
        : <div className="g-reihe g-rueckblick"><button type="button" className="g-knopf" disabled={laedt} onClick={() => void zusammenfassen()}>{laedt ? 'Wird geschrieben…' : 'Woche zusammenfassen'}</button></div>}
    </div>
  )
}
