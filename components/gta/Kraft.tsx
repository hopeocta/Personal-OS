'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '@/components/jobsuche/daten'
import { localDateKey } from '@/lib/dateUtils'
import { BESTWERT_EINHEITEN, type Bestwert, type KraftDaten } from '@/lib/types'
import { Verlauf } from './Verlauf'
import '@/components/jobsuche/jobsuche.css'
import './gta.css'

type Einheit = Bestwert['einheit']
type Uebung = { name: string; einheit: Einheit }
/** Diese Felder stehen immer da, weitere Übungen kommen dazu, sobald sie einmal eingetragen sind. */
const FEST: Uebung[] = [
  { name: 'Hip Thrust', einheit: 'kg' },
  { name: 'Latzug', einheit: 'kg' },
  { name: 'Squats', einheit: 'kg' },
  { name: 'Schrägbankdrücken Kurzhantel', einheit: 'kg pro Seite' },
]
const zahl = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2, useGrouping: false })
const tag = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`
const kurz = (b: Bestwert) => `${zahl(b.wert)}${b.wdh ? ` × ${b.wdh}` : ''}`
const besser = (a: Bestwert, b: Bestwert) => b.wert - a.wert || (b.wdh ?? 0) - (a.wdh ?? 0)
/** Geschätztes Maximum für eine Wiederholung nach Epley. Macht 30 × 10 und 35 × 5 vergleichbar. */
const maximum = (b: Bestwert) => (b.wdh && b.wdh > 1 ? b.wert * (1 + b.wdh / 30) : b.wert)

export function Kraft({ ohneTitel = false }: { ohneTitel?: boolean }) {
  const [daten, setDaten] = useState<KraftDaten | null>(null)
  const [fehler, setFehler] = useState('')
  const [datum, setDatum] = useState(localDateKey)
  const [felder, setFelder] = useState<Record<string, { wert?: string; wdh?: string }>>({})
  const [extra, setExtra] = useState<Uebung[]>([])
  const [neu, setNeu] = useState<Uebung | null>(null)
  const [offen, setOffen] = useState<string | null>(null)
  const [laeuft, setLaeuft] = useState(false)
  const [meldung, setMeldung] = useState('')

  const laden = useCallback(async () => {
    const r = await api<KraftDaten>('/api/bestwerte')
    if (r.ok) setDaten(r.daten)
    setFehler(r.ok ? '' : r.fehler)
  }, [])
  useEffect(() => {
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [laden])

  const verlaeufe = useMemo(() => {
    const m = new Map<string, Bestwert[]>()
    for (const w of daten?.werte ?? []) m.set(w.uebung, [...(m.get(w.uebung) ?? []), w])
    return m
  }, [daten])
  const uebungen = useMemo(() => {
    const l = [...FEST]
    const dazu = [...[...verlaeufe].map(([name, v]) => ({ name, einheit: v[0].einheit })), ...extra]
    for (const u of dazu) if (!l.some((x) => x.name.toLowerCase() === u.name.toLowerCase())) l.push(u)
    return l
  }, [verlaeufe, extra])
  const training = daten?.trainings.find((t) => t.tag === datum)
  const dauer = (min: number | null) => (min ? `, ${min} Minuten` : '')

  // Ohne Eingabe zeigt ein Feld, was an dem Tag schon gespeichert ist.
  const gespeichert = (name: string) => verlaeufe.get(name)?.find((w) => w.datum === datum)
  const feld = (name: string) => {
    const da = gespeichert(name)
    return { wert: felder[name]?.wert ?? (da ? zahl(da.wert) : ''), wdh: felder[name]?.wdh ?? da?.wdh?.toString() ?? '' }
  }
  const setze = (name: string, teil: { wert?: string; wdh?: string }) => {
    setMeldung('')
    setFelder((f) => ({ ...f, [name]: { ...f[name], ...teil } }))
  }

  async function speichern(e: React.FormEvent) {
    e.preventDefault()
    const eintraege = uebungen.filter((u) => felder[u.name]).map((u) => ({ uebung: u.name, einheit: u.einheit, ...feld(u.name) })).filter((x) => x.wert.trim() || x.wdh.trim())
    if (!eintraege.length) return setMeldung('Trag zuerst ein Gewicht ein')
    setLaeuft(true)
    const r = await api<KraftDaten>('/api/bestwerte', 'POST', { datum, eintraege })
    setLaeuft(false)
    if (!r.ok) return setFehler(r.fehler)
    setFehler('')
    setFelder({})
    setDaten(r.daten)
    setMeldung(eintraege.length === 1 ? 'Gespeichert' : `${eintraege.length} Übungen gespeichert`)
  }
  async function loeschen(b: Bestwert) {
    if (!window.confirm(`${b.uebung}, ${kurz(b)} vom ${tag(b.datum)} löschen?`)) return
    const r = await api(`/api/bestwerte?id=${b.id}`, 'DELETE')
    if (!r.ok) return setFehler(r.fehler)
    setDaten((d) => d && { ...d, werte: d.werte.filter((x) => x.id !== b.id) })
  }
  function dazu() {
    const name = neu?.name.trim()
    if (!neu || !name) return
    setExtra((l) => [...l, { ...neu, name }])
    setNeu(null)
  }

  return (
    <div className="g-kraft">
      {!ohneTitel && <h2>Kraft</h2>}
      {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p>{!daten && <button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button>}</div>}
      {!daten && !fehler && <p className="g-matt">Wird geladen…</p>}
      {daten && (
        <>
          <form onSubmit={(e) => void speichern(e)}>
            <label className="g-feld">Tag<input type="date" required max={localDateKey()} value={datum} onChange={(e) => { setDatum(e.target.value); setFelder({}); setMeldung('') }} /></label>
            <p className={training ? 'g-gut' : 'g-matt'}>{training ? `Krafttraining von Garmin erkannt${dauer(training.min)}${training.puls ? `, Puls ${training.puls}` : ''}.` : 'Von Garmin ist für diesen Tag noch kein Krafttraining da.'}</p>
            <div className="g-kraftzeile kopf" aria-hidden><span /><span>Gewicht</span><span>Wdh.</span></div>
            {uebungen.map((u) => {
              const zuletzt = verlaeufe.get(u.name)?.find((w) => w.datum < datum)
              const f = feld(u.name)
              const mitWdh = u.einheit.startsWith('kg')
              return (
                <div key={u.name} className="g-kraftzeile g-feld">
                  <span>{u.name}<small>{u.einheit}{zuletzt && `, zuletzt ${kurz(zuletzt)}`}</small></span>
                  <input inputMode="decimal" autoComplete="off" aria-label={`${u.name}, ${u.einheit}`} value={f.wert} onChange={(e) => setze(u.name, { wert: e.target.value })} />
                  {mitWdh ? <input inputMode="numeric" autoComplete="off" aria-label={`${u.name}, Wiederholungen`} value={f.wdh} onChange={(e) => setze(u.name, { wdh: e.target.value })} /> : <span />}
                </div>
              )
            })}
            <div className="g-reihe">
              <button className="g-knopf pink" disabled={laeuft}>{laeuft ? 'Speichert…' : 'Speichern'}</button>
              {!neu && <button type="button" className="g-knopf" onClick={() => setNeu({ name: '', einheit: 'kg' })}>Weitere Übung</button>}
              {meldung && <span role="status">{meldung}</span>}
            </div>
            {neu && (
              <div className="g-werte">
                <label className="g-feld">Name<input autoFocus maxLength={80} value={neu.name} onChange={(e) => setNeu({ ...neu, name: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); dazu() } }} /></label>
                <label className="g-feld">Einheit<select value={neu.einheit} onChange={(e) => setNeu({ ...neu, einheit: e.target.value as Einheit })}>{BESTWERT_EINHEITEN.map((x) => <option key={x}>{x}</option>)}</select></label>
                <div className="g-reihe"><button type="button" className="g-knopf" disabled={!neu.name.trim()} onClick={dazu}>Feld anlegen</button><button type="button" className="g-link" onClick={() => setNeu(null)}>Abbrechen</button></div>
              </div>
            )}
          </form>

          {verlaeufe.size > 0 && <h3>Entwicklung</h3>}
          {uebungen.filter((u) => verlaeufe.has(u.name)).map((u) => {
            const v = verlaeufe.get(u.name) ?? []
            const best = [...v].sort(besser)[0]
            const mitWdh = u.einheit.startsWith('kg')
            const punkte = v.filter((w) => !mitWdh || w.wdh).reverse()
            return (
              <div key={u.name} className="g-bestwert">
                <button type="button" aria-expanded={offen === u.name} onClick={() => setOffen(offen === u.name ? null : u.name)}>
                  <span>{u.name}<small>Bestwert vom {tag(best.datum)}</small></span>
                  <b>{zahl(best.wert)}<small>{best.einheit}{best.wdh ? ` × ${best.wdh}` : ''}</small></b>
                </button>
                {offen === u.name && (
                  <>
                    {punkte.length < 2
                      ? <p className="g-matt klein">Die Kurve erscheint ab zwei Tagen{mitWdh ? ' mit Gewicht und Wiederholungen' : ''}.</p>
                      : <>
                        <Verlauf name={u.name} farbe="#8be3a0" punkte={punkte.map((w) => ({ tag: w.datum, wert: maximum(w), text: `${kurz(w)}${w.wdh && w.wdh > 1 ? `, Maximum etwa ${zahl(Math.round(maximum(w) * 2) / 2)} ${w.einheit}` : ` ${w.einheit}`}` }))} />
                        {mitWdh && <p className="g-matt klein">Die Linie zeigt dein geschätztes Maximum für eine Wiederholung, berechnet aus Gewicht und Wiederholungen.</p>}
                      </>}
                    {v.map((w) => {
                      const t = daten.trainings.find((x) => x.tag === w.datum)
                      return <p key={w.id} className="g-erfolg"><span>{tag(w.datum)}: {kurz(w)}{t && <small>Garmin-Krafttraining{dauer(t.min)}</small>}</span><button type="button" className="g-link" onClick={() => void loeschen(w)}>Löschen</button></p>
                    })}
                  </>
                )}
              </div>
            )
          })}
        </>
      )}
    </div>
  )
}
