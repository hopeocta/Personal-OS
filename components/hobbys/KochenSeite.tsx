'use client'

import { useCallback, useEffect, useState } from 'react'
import { Seite } from '@/components/gta/Rahmen'
import { api } from '@/components/jobsuche/daten'
import { NutritionCard } from '@/components/dashboard/NutritionCard'
import { localDateKey } from '@/lib/dateUtils'
import { einzelneArtikel } from '@/lib/einkauf'
import type { Einkauf, Rezept } from '@/lib/types'

type Entwurf = { id: string | null; titel: string; zutaten: string; zubereitung: string; portionen: string; link: string }
const LEER: Entwurf = { id: null, titel: '', zutaten: '', zubereitung: '', portionen: '', link: '' }
const tagName = (tag: string) => new Date(`${tag}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' })

export function KochenSeite() {
  const [rezepte, setRezepte] = useState<Rezept[] | null>(null)
  const [liste, setListe] = useState<Einkauf[] | null>(null)
  const [fehler, setFehler] = useState('')
  const [entwurf, setEntwurf] = useState<Entwurf | null>(null)
  const [offen, setOffen] = useState<string | null>(null)
  const [artikel, setArtikel] = useState('')
  const [laeuft, setLaeuft] = useState(false)
  const [meldung, setMeldung] = useState('')
  const heute = localDateKey()

  const laden = useCallback(async () => {
    const [r, e] = await Promise.all([api<Rezept[]>('/api/rezepte'), api<Einkauf[]>('/api/einkauf')])
    if (r.ok) setRezepte(r.daten)
    if (e.ok) setListe(e.daten)
    setFehler(!r.ok ? r.fehler : !e.ok ? e.fehler : '')
  }, [])
  useEffect(() => {
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [laden])
  useEffect(() => {
    if (!meldung) return
    const id = setTimeout(() => setMeldung(''), 6000)
    return () => clearTimeout(id)
  }, [meldung])

  async function aendere(r: Rezept, body: Partial<Rezept>) {
    setLaeuft(true)
    const a = await api<Rezept>(`/api/rezepte/${r.id}`, 'PATCH', body)
    setLaeuft(false)
    if (!a.ok) return setMeldung(a.fehler)
    setRezepte((l) => l && l.map((x) => (x.id === r.id ? a.daten : x)))
  }
  async function speichern(e: React.FormEvent) {
    e.preventDefault()
    if (!entwurf) return
    const { id, ...felder } = entwurf
    setLaeuft(true)
    const r = await api<Rezept>(id ? `/api/rezepte/${id}` : '/api/rezepte', id ? 'PATCH' : 'POST', { ...felder, zutaten: felder.zutaten.split('\n') })
    setLaeuft(false)
    if (!r.ok) return setMeldung(r.fehler)
    setEntwurf(null)
    setOffen(r.daten.id)
    await laden()
  }
  async function loeschen(r: Rezept) {
    if (!window.confirm(`„${r.titel}“ endgültig löschen?`)) return
    const a = await api(`/api/rezepte/${r.id}`, 'DELETE')
    if (!a.ok) return setMeldung(a.fehler)
    setRezepte((l) => l && l.filter((x) => x.id !== r.id))
  }
  /** Was schon auf der Liste steht, kommt nicht doppelt drauf. */
  async function einkaufen(neu: string[]) {
    const da = new Set((liste ?? []).map((x) => x.text.toLowerCase()))
    const fehlt = neu.filter((x) => !da.has(x.trim().toLowerCase()))
    if (!fehlt.length) { setMeldung('Steht schon alles auf der Liste'); return false }
    setLaeuft(true)
    const r = await api<Einkauf[]>('/api/einkauf', 'POST', { artikel: fehlt })
    setLaeuft(false)
    if (!r.ok) { setMeldung(r.fehler); return false }
    setListe(r.daten)
    setMeldung(`${fehlt.length} Artikel auf der Einkaufsliste`)
    return true
  }
  async function abhaken(x: Einkauf) {
    setListe((l) => l && l.filter((y) => y.id !== x.id))
    const r = await api(`/api/einkauf?id=${x.id}`, 'DELETE')
    if (!r.ok) { setMeldung(r.fehler); await laden() }
  }

  const geplant = (rezepte ?? []).filter((r) => r.geplant_am && r.geplant_am >= heute).sort((a, b) => (a.geplant_am ?? '').localeCompare(b.geplant_am ?? ''))
  return (
    <Seite titel="Kochen" unter="hobbys" text="Rezepte sammeln, Zutaten mit einem Klick auf die Einkaufsliste, die du auch im Telegram-Bot hast.">
      <div className="g-raster">
        <section className="g-kasten b8" style={{ '--f': '#f3c14b' } as React.CSSProperties}>
          <h2>Rezepte {rezepte && <span>{rezepte.length}</span>}</h2>
          <div className="g-reihe" style={{ marginBottom: 10 }}><button type="button" className="g-knopf pink" onClick={() => setEntwurf(LEER)}>Neues Rezept</button></div>
          {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
          {!rezepte && !fehler && <p className="g-matt">Rezepte werden geladen…</p>}
          {rezepte?.length === 0 && <p className="g-matt">Noch kein Rezept. Fang mit einem an, das du ohnehin oft kochst.</p>}
          {rezepte?.map((r) => (
            <article key={r.id} className="g-quest">
              <button type="button" className="g-quest-kopf" aria-expanded={offen === r.id} onClick={() => setOffen(offen === r.id ? null : r.id)}>
                <b>{r.titel}</b>
                <small>{[r.portionen && `${r.portionen} Portionen`, `${r.zutaten.length} Zutaten`, r.bewertung && `${r.bewertung} von 5`, r.gekocht > 0 && `${r.gekocht}-mal gekocht`].filter(Boolean).join(', ')}</small>
              </button>
              {offen === r.id && (
                <div className="g-quest-inhalt">
                  {r.zutaten.length > 0 && <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc' }}>{r.zutaten.map((z, i) => <li key={i}>{z}</li>)}</ul>}
                  {r.zubereitung && <p className="g-text" style={{ color: '#fff' }}>{r.zubereitung}</p>}
                  {r.link && <p><a className="g-link" href={r.link} target="_blank" rel="noreferrer">Originalrezept</a></p>}
                  <div className="g-reihe">
                    <label className="g-feld">Kochen am<input type="date" min={heute} value={r.geplant_am ?? ''} onChange={(e) => void aendere(r, { geplant_am: e.target.value })} /></label>
                    <div className="g-status" role="group" aria-label="Bewertung" style={{ alignSelf: 'flex-end' }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${n} von 5`} aria-pressed={r.bewertung === n} onClick={() => void aendere(r, { bewertung: r.bewertung === n ? null : n })}>{n}</button>)}</div>
                  </div>
                  <div className="g-reihe">
                    <button type="button" className="g-knopf pink" disabled={laeuft || !r.zutaten.length} onClick={() => void einkaufen(r.zutaten)}>Auf die Einkaufsliste</button>
                    <button type="button" className="g-knopf" disabled={laeuft} onClick={() => void aendere(r, { gekocht: r.gekocht + 1, gekocht_am: heute, geplant_am: null })}>Gekocht</button>
                    <button type="button" className="g-knopf" onClick={() => setEntwurf({ id: r.id, titel: r.titel, zutaten: r.zutaten.join('\n'), zubereitung: r.zubereitung ?? '', portionen: r.portionen?.toString() ?? '', link: r.link ?? '' })}>Ändern</button>
                    <button type="button" className="g-link" onClick={() => void loeschen(r)}>Löschen</button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </section>
        <div className="g-stapel">
          <section className="g-kasten" style={{ '--f': '#8be3a0' } as React.CSSProperties}>
            <h2>Einkaufsliste {liste && <span>{liste.length}</span>}</h2>
            <form className="g-reihe" onSubmit={(e) => { e.preventDefault(); void einkaufen(einzelneArtikel(artikel)).then((ok) => { if (ok) setArtikel('') }) }}>
              <label className="g-feld" style={{ flex: '1 1 140px' }}>Artikel<input required value={artikel} onChange={(e) => setArtikel(e.target.value)} /></label>
              <button className="g-knopf" style={{ alignSelf: 'flex-end' }} disabled={laeuft}>Dazu</button>
            </form>
            {liste?.length === 0 && <p className="g-matt">Nichts einzukaufen.</p>}
            {liste?.map((x) => <label key={x.id} className="g-haken g-tagesquest"><input type="checkbox" checked={false} onChange={() => void abhaken(x)} />{x.text}</label>)}
          </section>
          {geplant.length > 0 && <section className="g-kasten"><h2>Geplant</h2>{geplant.map((r) => <p key={r.id} className="g-erfolg"><span>{r.titel}</span><small>{r.geplant_am && tagName(r.geplant_am)}</small></p>)}</section>}
          <div className="g-alt"><NutritionCard date={heute} /></div>
        </div>
      </div>
      {entwurf && (
        <form className="g-fenster" onSubmit={(e) => void speichern(e)} aria-label="Rezept bearbeiten">
          <header><h2>{entwurf.id ? 'Rezept ändern' : 'Neues Rezept'}</h2><button type="button" className="g-zu" onClick={() => setEntwurf(null)} aria-label="Fenster schließen">×</button></header>
          <div className="g-fenster-inhalt">
            <label className="g-feld">Name<input required autoFocus maxLength={200} value={entwurf.titel} onChange={(e) => setEntwurf({ ...entwurf, titel: e.target.value })} /></label>
            <label className="g-feld">Zutaten, eine pro Zeile<textarea rows={8} placeholder={'500 g Hähnchen\n250 g Reis'} value={entwurf.zutaten} onChange={(e) => setEntwurf({ ...entwurf, zutaten: e.target.value })} /></label>
            <label className="g-feld">Zubereitung<textarea rows={7} value={entwurf.zubereitung} onChange={(e) => setEntwurf({ ...entwurf, zubereitung: e.target.value })} /></label>
            <label className="g-feld">Portionen<input type="number" min={1} max={50} value={entwurf.portionen} onChange={(e) => setEntwurf({ ...entwurf, portionen: e.target.value })} /></label>
            <label className="g-feld">Link<input type="url" placeholder="https://" value={entwurf.link} onChange={(e) => setEntwurf({ ...entwurf, link: e.target.value })} /></label>
          </div>
          <footer><button className="g-knopf pink" disabled={laeuft}>{laeuft ? 'Speichert…' : 'Speichern'}</button></footer>
        </form>
      )}
      {meldung && <div className="g-meldung" role="status">{meldung}</div>}
    </Seite>
  )
}
