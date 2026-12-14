'use client'

import { useEffect, useState } from 'react'
import { Seite } from '@/components/gta/Rahmen'
import { api } from '@/components/jobsuche/daten'
import type { Hobby, HobbyProjekt, JobOrt } from '@/lib/types'
import { FERTIG, HOBBYS, MAX_OFFEN, montag, offen, useProjekte, vorschlag } from './daten'

const ARTEN = Object.keys(HOBBYS) as Hobby[]
type Entwurf = { id: string; titel: string; naechster_schritt: string; notiz: string; link: string; bpm: string; tonart: string; ort_id: string }

export function HobbysSeite({ orte }: { orte: Pick<JobOrt, 'id' | 'name'>[] }) {
  const { projekte, setProjekte, fehler, laden } = useProjekte()
  const [filter, setFilter] = useState<Hobby | null>(null)
  const [neu, setNeu] = useState<{ titel: string; hobby: Hobby }>({ titel: '', hobby: 'musik' })
  const [entwurf, setEntwurf] = useState<Entwurf | null>(null)
  const [laeuft, setLaeuft] = useState(false)
  const [meldung, setMeldung] = useState('')
  const [banner, setBanner] = useState('')
  const woche = montag()

  useEffect(() => {
    if (!meldung) return
    const id = setTimeout(() => setMeldung(''), 6000)
    return () => clearTimeout(id)
  }, [meldung])

  async function aendere(p: HobbyProjekt, body: Partial<Record<keyof HobbyProjekt, unknown>>) {
    setLaeuft(true)
    const r = await api<HobbyProjekt>(`/api/hobbys/${p.id}`, 'PATCH', body)
    setLaeuft(false)
    if (!r.ok) { setMeldung(r.fehler); return false }
    setProjekte((l) => l && l.map((x) => (x.id === p.id ? r.daten : x)))
    if (r.daten.phase === FERTIG && p.phase !== FERTIG) setBanner(p.titel)
    return true
  }
  // Eine neue Phase bringt ihren eigenen ersten Schritt mit, der alte ist damit erledigt.
  const inPhase = (p: HobbyProjekt, phase: number) => phase !== p.phase && void aendere(p, { phase, geparkt: false, naechster_schritt: vorschlag(p.hobby, phase) })

  async function anlegen(e: React.FormEvent) {
    e.preventDefault()
    setLaeuft(true)
    const r = await api<HobbyProjekt>('/api/hobbys', 'POST', { ...neu, naechster_schritt: vorschlag(neu.hobby, 0) })
    setLaeuft(false)
    if (!r.ok) return setMeldung(r.fehler)
    setNeu({ ...neu, titel: '' })
    setFilter(null)
    setProjekte((l) => [r.daten, ...(l ?? [])])
  }
  async function speichern(e: React.FormEvent) {
    e.preventDefault()
    const p = projekte?.find((x) => x.id === entwurf?.id)
    if (!p || !entwurf) return
    if (await aendere(p, { ...entwurf, id: undefined })) setEntwurf(null)
  }
  async function loeschen(p: HobbyProjekt) {
    if (!window.confirm(`„${p.titel}“ endgültig löschen?`)) return
    const r = await api(`/api/hobbys/${p.id}`, 'DELETE')
    if (!r.ok) return setMeldung(r.fehler)
    setEntwurf(null)
    setProjekte((l) => l && l.filter((x) => x.id !== p.id))
  }

  const alle = projekte ?? []
  const aktiv = alle.filter(offen)
  const gezeigt = aktiv.filter((p) => !filter || p.hobby === filter)
  const gewaehlt = aktiv.filter((p) => p.woche === woche)
  const geparkt = alle.filter((p) => p.geparkt && p.phase < FERTIG)
  const fertig = alle.filter((p) => p.phase === FERTIG)
  const ortName = (id: string | null) => orte.find((o) => o.id === id)?.name
  const oeffne = (p: HobbyProjekt) => setEntwurf({
    id: p.id, titel: p.titel, naechster_schritt: p.naechster_schritt ?? '', notiz: p.notiz ?? '', link: p.link ?? '', bpm: p.bpm?.toString() ?? '', tonart: p.tonart ?? '', ort_id: p.ort_id ?? '',
  })
  const feld = (key: Exclude<keyof Entwurf, 'id'>) => ({
    value: entwurf?.[key] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setEntwurf((x) => x && { ...x, [key]: e.target.value }),
  })
  const offenesProjekt = alle.find((p) => p.id === entwurf?.id)

  const karte = (p: HobbyProjekt) => {
    const h = HOBBYS[p.hobby]
    return (
      <article key={p.id} className="g-projekt" style={{ '--f': h.farbe } as React.CSSProperties}>
        <div className="kopf">
          <h3>{p.titel}</h3>
          <small className="g-matt">{[h.name, p.bpm && `${p.bpm} BPM`, p.tonart, ortName(p.ort_id)].filter(Boolean).join(', ')}</small>
        </div>
        <div className="g-phasen" role="group" aria-label="Phase">
          {h.phasen.map(([name], i) => (
            <button key={name} type="button" className={i <= p.phase ? 'da' : ''} aria-current={i === p.phase ? 'step' : undefined} disabled={laeuft} onClick={() => inPhase(p, i)}>{name}</button>
          ))}
        </div>
        <p className="schritt"><small>Nächster Schritt</small>{p.naechster_schritt || 'Noch keiner notiert'}</p>
        <div className="g-reihe">
          <button type="button" className="g-knopf pink" disabled={laeuft} onClick={() => inPhase(p, p.phase + 1)}>{p.phase + 1 === FERTIG ? 'Fertig' : `Weiter zu ${h.phasen[p.phase + 1][0]}`}</button>
          <button type="button" className="g-knopf" disabled={laeuft} onClick={() => void aendere(p, { woche: p.woche === woche ? null : woche })}>{p.woche === woche ? 'Nicht diese Woche' : 'Diese Woche'}</button>
          <button type="button" className="g-knopf" onClick={() => oeffne(p)}>Bearbeiten</button>
          {p.link && <a className="g-knopf" href={p.link} target="_blank" rel="noreferrer">Öffnen</a>}
        </div>
      </article>
    )
  }

  return (
    <Seite titel="Hobbys" unter="hobbys" text="Wenige Projekte, immer ein nächster Schritt. Was liegen bleibt, wird geparkt und läuft dir nicht weg.">
      <div className="g-raster">
        <div className="g-stapel b8">
          <section className="g-kasten" style={{ '--f': '#f27ba5' } as React.CSSProperties}>
            <form className="g-reihe" onSubmit={(e) => void anlegen(e)}>
              <label className="g-feld breit">Neue Idee<input required maxLength={200} placeholder="z. B. Drill-Beat mit Streichern" value={neu.titel} onChange={(e) => setNeu({ ...neu, titel: e.target.value })} /></label>
              <div className="g-status" role="group" aria-label="Hobby" style={{ alignSelf: 'flex-end' }}>
                {ARTEN.map((a) => <button key={a} type="button" aria-pressed={neu.hobby === a} onClick={() => setNeu({ ...neu, hobby: a })}>{HOBBYS[a].name}</button>)}
              </div>
              <button className="g-knopf pink" style={{ alignSelf: 'flex-end' }} disabled={laeuft}>Festhalten</button>
            </form>
          </section>
          <section className="g-kasten">
            <h2>Laufende Projekte {projekte && <span>{aktiv.length}</span>}</h2>
            {aktiv.length > MAX_OFFEN && <p className="g-hinweis" style={{ marginBottom: 12 }}>Du hast {aktiv.length} Projekte offen. Mach erst eins fertig oder park eins, dann kommst du schneller voran.</p>}
            {aktiv.length > 1 && (
              <div className="g-status" role="group" aria-label="Filter" style={{ marginBottom: 16 }}>
                <button type="button" aria-pressed={!filter} onClick={() => setFilter(null)}>Alle</button>
                {ARTEN.map((a) => <button key={a} type="button" aria-pressed={filter === a} onClick={() => setFilter(a)}>{HOBBYS[a].name}</button>)}
              </div>
            )}
            {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
            {!projekte && !fehler && <p className="g-matt">Projekte werden geladen…</p>}
            {projekte && !gezeigt.length && <p className="g-matt">{filter ? 'Hier läuft gerade nichts.' : 'Noch kein Projekt. Schreib oben deine erste Idee auf.'}</p>}
            {gezeigt.map(karte)}
          </section>
        </div>
        <div className="g-stapel">
          <section className="g-kasten" style={{ '--f': '#3fe0c5' } as React.CSSProperties}>
            <h2>Diese Woche</h2>
            {gewaehlt.length
              ? gewaehlt.map((p) => <p key={p.id} className="g-tagesquest"><b style={{ fontWeight: 500 }}>{p.titel}</b><br />{p.naechster_schritt}</p>)
              : <p className="g-matt">Wähl ein Projekt für diese Woche. Ein Tag muss nicht feststehen, am Sonntag verfällt die Auswahl von selbst.</p>}
          </section>
          <section className="g-kasten" style={{ '--f': '#8be3a0' } as React.CSSProperties}>
            <h2>Fertig <span>{fertig.length}</span></h2>
            {!fertig.length && <p className="g-matt">Hier sammelt sich, was du abschließt.</p>}
            {fertig.map((p) => (
              <p key={p.id} className="g-erfolg">
                <button type="button" style={{ textAlign: 'left' }} onClick={() => oeffne(p)}>{p.titel}</button>
                <small>{HOBBYS[p.hobby].name}{p.fertig_am && `, ${new Date(p.fertig_am).toLocaleDateString('de-DE')}`}</small>
              </p>
            ))}
          </section>
          {geparkt.length > 0 && (
            <section className="g-kasten">
              <h2>Geparkt <span>{geparkt.length}</span></h2>
              {geparkt.map((p) => <p key={p.id} className="g-erfolg"><button type="button" style={{ textAlign: 'left' }} onClick={() => oeffne(p)}>{p.titel}</button><button type="button" className="g-link" disabled={laeuft} onClick={() => void aendere(p, { geparkt: false })}>Weitermachen</button></p>)}
            </section>
          )}
        </div>
      </div>

      {entwurf && offenesProjekt && (
        <form className="g-fenster" onSubmit={(e) => void speichern(e)} aria-label="Projekt bearbeiten">
          <header><h2>{HOBBYS[offenesProjekt.hobby].name}</h2><button type="button" className="g-zu" onClick={() => setEntwurf(null)} aria-label="Fenster schließen">×</button></header>
          <div className="g-fenster-inhalt">
            <label className="g-feld">Titel<input required maxLength={200} {...feld('titel')} /></label>
            <label className="g-feld">Nächster Schritt<input maxLength={300} {...feld('naechster_schritt')} /></label>
            {offenesProjekt.hobby === 'musik' && <div className="g-zwei"><label className="g-feld">BPM<input type="number" min={20} max={300} {...feld('bpm')} /></label><label className="g-feld">Tonart<input maxLength={20} placeholder="Am" {...feld('tonart')} /></label></div>}
            <label className="g-feld">{offenesProjekt.hobby === 'foto' ? 'Link zum Album' : 'Link'}<input type="url" placeholder="https://" {...feld('link')} /></label>
            <label className="g-feld">Ort auf der Karte
              <select {...feld('ort_id')}><option value="">Kein Ort</option>{orte.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
            </label>
            <label className="g-feld">{offenesProjekt.hobby === 'musik' ? 'Text und Notizen' : 'Notizen'}<textarea rows={12} {...feld('notiz')} /></label>
          </div>
          <footer>
            <button type="button" className="g-knopf rot" onClick={() => void loeschen(offenesProjekt)}>Löschen</button>
            {offenesProjekt.phase < FERTIG
              ? <button type="button" className="g-knopf" disabled={laeuft} onClick={() => { void aendere(offenesProjekt, { geparkt: !offenesProjekt.geparkt, woche: null }); setEntwurf(null) }}>{offenesProjekt.geparkt ? 'Weitermachen' : 'Parken'}</button>
              : <button type="button" className="g-knopf" disabled={laeuft} onClick={() => { inPhase(offenesProjekt, FERTIG - 1); setEntwurf(null) }}>Wieder öffnen</button>}
            <button className="g-knopf pink" disabled={laeuft}>{laeuft ? 'Speichert…' : 'Speichern'}</button>
          </footer>
        </form>
      )}
      {meldung && <div className="g-meldung" role="status">{meldung}</div>}
      {banner && <button type="button" className="g-banner" style={{ '--f': '#8be3a0', position: 'fixed' } as React.CSSProperties} onClick={() => setBanner('')}><b>Fertig</b><span>{banner}</span></button>}
    </Seite>
  )
}
