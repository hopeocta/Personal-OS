'use client'

import { useCallback, useEffect, useState } from 'react'
import { LiteraturCard } from '@/components/dashboard/LiteraturCard'
import { api } from '@/components/jobsuche/daten'
import { VALID_CATEGORIES } from '@/lib/categories'
import type { KnowledgeEntry, LiteraturEntry } from '@/lib/types'
import { Seite } from './Rahmen'

type Eintrag = Pick<KnowledgeEntry, 'id' | 'raw_text' | 'category' | 'summary' | 'created_at'>

export function WissenSeite({ literatur, kw, jahr }: { literatur: LiteraturEntry[]; kw: number; jahr: number }) {
  const [suche, setSuche] = useState('')
  const [fach, setFach] = useState('Alle')
  const [berichte, setBerichte] = useState(false)
  const [liste, setListe] = useState<Eintrag[] | null>(null)
  const [fehler, setFehler] = useState('')
  const [offen, setOffen] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [kategorie, setKategorie] = useState<string>('Allgemein')
  const [speichert, setSpeichert] = useState(false)
  const [meldung, setMeldung] = useState('')

  const laden = useCallback(async () => {
    const r = await api<Eintrag[]>(`/api/knowledge?limit=40${berichte ? '' : '&berichte=0'}&category=${encodeURIComponent(fach)}&search=${encodeURIComponent(suche.trim())}`)
    setFehler(r.ok ? '' : r.fehler)
    if (r.ok) setListe(r.daten)
  }, [suche, fach, berichte])
  useEffect(() => {
    const id = setTimeout(() => void laden(), 300)
    return () => clearTimeout(id)
  }, [laden])

  async function speichern(e: React.FormEvent) {
    e.preventDefault()
    setSpeichert(true)
    setMeldung('')
    // Mit fester Kategorie läuft kein Claude-Aufruf.
    const r = await api('/api/knowledge', 'POST', { raw_text: text, source: 'manual', category: kategorie })
    setSpeichert(false)
    if (!r.ok) return setMeldung(r.fehler)
    setText('')
    setMeldung('Gespeichert')
    await laden()
  }

  return (
    <Seite titel="Wissen" text="Alles, was du gesammelt hast, durchsuchbar.">
      <div className="g-raster">
        <section className="g-kasten b8" style={{ '--f': '#3fe0c5' } as React.CSSProperties}>
          <h2>Suchen</h2>
          <div className="g-reihe" style={{ marginBottom: 12 }}>
            <label className="g-feld breit">Begriff<input type="search" value={suche} placeholder="z. B. Periimplantitis" onChange={(e) => setSuche(e.target.value)} /></label>
            <label className="g-feld">Fach<select value={fach} onChange={(e) => setFach(e.target.value)}><option>Alle</option>{VALID_CATEGORIES.map((k) => <option key={k}>{k}</option>)}</select></label>
            <label className="g-haken" style={{ alignSelf: 'flex-end' }}><input type="checkbox" checked={berichte} onChange={(e) => setBerichte(e.target.checked)} />Auch automatische Berichte</label>
          </div>
          {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
          {!liste && !fehler && <p className="g-matt">Einträge werden geladen…</p>}
          {liste?.length === 0 && <p className="g-matt">Nichts gefunden. Versuch einen kürzeren Begriff.</p>}
          {liste?.map((e) => (
            <article key={e.id} className="g-quest">
              <button type="button" className="g-quest-kopf" aria-expanded={offen === e.id} onClick={() => setOffen(offen === e.id ? null : e.id)}>
                <b>{e.summary || e.raw_text.slice(0, 90)}</b>
                <small>{e.category ?? 'Ohne Fach'}, {new Date(e.created_at).toLocaleDateString('de-DE')}</small>
              </button>
              {offen === e.id && <div className="g-quest-inhalt"><p className="g-text" style={{ color: '#fff' }}>{e.raw_text}</p></div>}
            </article>
          ))}
          {liste?.length === 40 && <p className="g-matt" style={{ marginTop: 12 }}>Es gibt mehr Treffer. Such genauer, um sie einzugrenzen.</p>}
        </section>
        <div className="g-stapel">
          <section className="g-kasten" style={{ '--f': '#f27ba5' } as React.CSSProperties}>
            <h2>Festhalten</h2>
            <form onSubmit={(e) => void speichern(e)} className="g-stapel" style={{ gap: 12 }}>
              <label className="g-feld">Notiz<textarea required rows={6} value={text} onChange={(e) => setText(e.target.value)} /></label>
              <label className="g-feld">Fach<select value={kategorie} onChange={(e) => setKategorie(e.target.value)}>{VALID_CATEGORIES.map((k) => <option key={k}>{k}</option>)}</select></label>
              <div className="g-reihe"><button className="g-knopf pink" disabled={speichert}>{speichert ? 'Speichert…' : 'Speichern'}</button><span role="status" className="g-matt">{meldung}</span></div>
            </form>
          </section>
          <div className="g-alt"><LiteraturCard articles={literatur} kw={kw} year={jahr} /></div>
        </div>
      </div>
    </Seite>
  )
}
