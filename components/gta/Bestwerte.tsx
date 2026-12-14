'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '@/components/jobsuche/daten'
import { localDateKey } from '@/lib/dateUtils'
import { BESTWERT_EINHEITEN, type Bestwert } from '@/lib/types'
import '@/components/jobsuche/jobsuche.css'
import './gta.css'

type Entwurf = { uebung: string; wert: string; einheit: Bestwert['einheit']; wdh: string; datum: string }
const zahl = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 })
const tag = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`
const wertText = (b: Bestwert) => `${zahl(b.wert)} ${b.einheit}${b.wdh ? ` × ${b.wdh}` : ''}`
const besser = (a: Bestwert, b: Bestwert) => b.wert - a.wert || (b.wdh ?? 0) - (a.wdh ?? 0)

/** Höchster Wert je Übung. Ein Klick zeigt den Verlauf und trägt einen neuen Wert ein. */
export function Bestwerte({ ohneTitel = false }: { ohneTitel?: boolean }) {
  const [werte, setWerte] = useState<Bestwert[] | null>(null)
  const [fehler, setFehler] = useState('')
  const [offen, setOffen] = useState<string | null>(null) // Übung, '' = neue Übung
  const [entwurf, setEntwurf] = useState<Entwurf | null>(null)
  const [laeuft, setLaeuft] = useState(false)

  const laden = useCallback(async () => {
    const r = await api<Bestwert[]>('/api/bestwerte')
    if (r.ok) setWerte(r.daten)
    setFehler(r.ok ? '' : r.fehler)
  }, [])
  useEffect(() => {
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [laden])

  const uebungen = useMemo(() => {
    const m = new Map<string, Bestwert[]>()
    for (const w of werte ?? []) m.set(w.uebung, [...(m.get(w.uebung) ?? []), w])
    return [...m].map(([name, verlauf]) => ({ name, verlauf, best: [...verlauf].sort(besser)[0], erster: verlauf[verlauf.length - 1] })).sort((a, b) => a.name.localeCompare(b.name, 'de'))
  }, [werte])

  function oeffne(name: string | null, einheit: Bestwert['einheit'] = 'kg') {
    setFehler('')
    setOffen(name)
    setEntwurf(name === null ? null : { uebung: name, wert: '', einheit, wdh: '', datum: localDateKey() })
  }
  async function speichern(e: React.FormEvent) {
    e.preventDefault()
    if (!entwurf) return
    setLaeuft(true)
    const r = await api<Bestwert[]>('/api/bestwerte', 'POST', entwurf)
    setLaeuft(false)
    if (!r.ok) return setFehler(r.fehler)
    setWerte(r.daten)
    oeffne(null)
  }
  async function loeschen(b: Bestwert) {
    if (!window.confirm(`${wertText(b)} vom ${tag(b.datum)} löschen?`)) return
    const r = await api(`/api/bestwerte?id=${b.id}`, 'DELETE')
    if (!r.ok) return setFehler(r.fehler)
    setWerte((l) => l && l.filter((x) => x.id !== b.id))
  }

  const formular = entwurf && (
    <form className="g-quest-form" onSubmit={(e) => void speichern(e)}>
      {offen === '' && <label className="g-feld">Übung<input required maxLength={80} placeholder="z. B. Kreuzheben" value={entwurf.uebung} onChange={(e) => setEntwurf({ ...entwurf, uebung: e.target.value })} /></label>}
      <div className="g-werte">
        <label className="g-feld">{offen === '' ? 'Wert' : `Wert in ${entwurf.einheit}`}<input required inputMode="decimal" value={entwurf.wert} onChange={(e) => setEntwurf({ ...entwurf, wert: e.target.value })} /></label>
        {offen === '' && <label className="g-feld">Einheit<select value={entwurf.einheit} onChange={(e) => setEntwurf({ ...entwurf, einheit: e.target.value as Bestwert['einheit'] })}>{BESTWERT_EINHEITEN.map((x) => <option key={x}>{x}</option>)}</select></label>}
        {entwurf.einheit.startsWith('kg') && <label className="g-feld">Wiederholungen<input inputMode="numeric" placeholder="optional" value={entwurf.wdh} onChange={(e) => setEntwurf({ ...entwurf, wdh: e.target.value })} /></label>}
        <label className="g-feld">Datum<input type="date" required max={localDateKey()} value={entwurf.datum} onChange={(e) => setEntwurf({ ...entwurf, datum: e.target.value })} /></label>
      </div>
      <div className="g-reihe"><button className="g-knopf pink" disabled={laeuft}>{laeuft ? 'Speichert…' : 'Speichern'}</button><button type="button" className="g-knopf" onClick={() => oeffne(null)}>Abbrechen</button></div>
    </form>
  )

  return (
    <div>
      {!ohneTitel && <h2>Bestwerte</h2>}
      {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p>{!werte && <button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button>}</div>}
      {!werte && !fehler && <p className="g-matt g-tagesquest">Wird geladen…</p>}
      {werte?.length === 0 && <p className="g-matt g-tagesquest">Noch kein Bestwert.</p>}
      {uebungen.map((u) => {
        const plus = u.best.wert - u.erster.wert
        return (
          <div key={u.name} className="g-bestwert">
            <button type="button" aria-expanded={offen === u.name} onClick={() => (offen === u.name ? oeffne(null) : oeffne(u.name, u.best.einheit))}>
              <span>{u.name}<small>{tag(u.best.datum)}{plus > 0 && `, +${zahl(plus)} seit ${tag(u.erster.datum)}`}</small></span>
              <b>{zahl(u.best.wert)}<small>{u.best.einheit}{u.best.wdh ? ` × ${u.best.wdh}` : ''}</small></b>
            </button>
            {offen === u.name && (
              <>
                {formular}
                {u.verlauf.map((b) => <p key={b.id} className="g-erfolg"><span>{tag(b.datum)}: {wertText(b)}</span><button type="button" className="g-link" onClick={() => void loeschen(b)}>Löschen</button></p>)}
              </>
            )}
          </div>
        )
      })}
      {werte && (offen === '' ? formular : <div className="g-reihe"><button type="button" className="g-knopf" onClick={() => oeffne('')}>Neue Übung</button></div>)}
    </div>
  )
}
