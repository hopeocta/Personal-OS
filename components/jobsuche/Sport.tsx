'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { SportDaten } from '@/lib/types'
import { api } from './daten'
import { SPORT_FARBE, ZEITRAEUME, useSport, type Zeitraum, type useStrecken } from './sportDaten'

const datum = (tag: string, jahr = false) => `${tag.slice(8, 10)}.${tag.slice(5, 7)}.${jahr ? tag.slice(0, 4) : ''}`
const dauer = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`)
const TYP: [string, string][] = [
  ['indoor_cycling', 'Rad drinnen'], ['swim', 'Schwimmen'], ['cycl', 'Radfahren'], ['bik', 'Radfahren'], ['run', 'Laufen'],
  ['strength', 'Krafttraining'], ['walk', 'Gehen'], ['hik', 'Wandern'], ['multi', 'Triathlon'],
]
const typName = (typ: string | null) => TYP.find(([t]) => typ?.includes(t))?.[1] ?? 'Training'
const Balken = ({ anteil, farbe }: { anteil: number; farbe: string }) => (
  <i className="g-balken"><span style={{ width: `${Math.min(1, anteil) * 100}%`, background: farbe }} /></i>
)

export function Wochenquests({ daten }: { daten: SportDaten }) {
  return (
    <div>
      <h2>Wochenquests</h2>
      {daten.ruhe && <p className="g-ruhe"><b>Heute zählt Ruhe</b>{daten.ruhe} Die Wochenquests laufen dir nicht weg.</p>}
      {daten.wochenquests.map((q) => {
        const fertig = q.stand >= q.ziel
        return (
          <div key={q.titel} className="g-stufe">
            <div><b>{q.titel}</b><span style={fertig ? { color: 'var(--cash)' } : undefined}>{fertig ? 'Geschafft' : `${q.stand} von ${q.ziel}`}</span></div>
            <Balken anteil={q.stand / q.ziel} farbe={fertig ? 'var(--cash)' : 'var(--gelb)'} />
            <small>{fertig ? `${q.stand} ${q.einheit}` : q.einheit}</small>
          </div>
        )
      })}
    </div>
  )
}

/** Wochenquests mit eigenem Abruf, für den Bereich Quests. */
export function WochenquestsGeladen() {
  const { sport, fehler, laden } = useSport(true)
  if (sport) return <Wochenquests daten={sport} />
  return <div><h2>Wochenquests</h2>{fehler
    ? <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>
    : <p className="g-matt g-tagesquest">Wird geladen…</p>}</div>
}

/** Meldet Level und Erfolge, die seit dem letzten Besuch in diesem Browser dazugekommen sind. */
function neuesSeit(daten: SportDaten): { text: string; unten: string } | null {
  const erfolge = daten.erfolge.filter((e) => e.am)
  const level = Object.fromEntries(daten.faehigkeiten.map((f) => [f.art, f.level]))
  try {
    const alt = JSON.parse(localStorage.getItem('g-sport') ?? 'null') as { erfolge: string[]; level: Record<string, number> } | null
    localStorage.setItem('g-sport', JSON.stringify({ erfolge: erfolge.map((e) => e.id), level }))
    if (!alt) return null
    const neu = erfolge.filter((e) => !alt.erfolge.includes(e.id))
    if (neu.length) return { text: 'Erfolg', unten: neu.map((e) => e.titel).join(', ') }
    const hoch = daten.faehigkeiten.filter((f) => f.level > (alt.level[f.art] ?? f.level))
    if (hoch.length) return { text: 'Level up', unten: hoch.map((f) => `${f.name} Level ${f.level}`).join(', ') }
  } catch (err) {
    console.error('[sport] Merker:', err)
  }
  return null
}

export function Sport({ strecken, zeitraum, wahl, onZeitraum, onWahl, onMeldung, onNeu }: {
  strecken: ReturnType<typeof useStrecken>
  zeitraum: Zeitraum
  wahl: number | null
  onZeitraum: (z: Zeitraum) => void
  onWahl: (id: number | null) => void
  onMeldung: (text: string) => void
  onNeu: (text: string, unten: string) => void
}) {
  const { sport, fehler, laden } = useSport(true)
  const [abruf, setAbruf] = useState('')
  const stopp = useRef(false)
  const melde = useRef(onNeu)
  useEffect(() => { melde.current = onNeu })
  useEffect(() => {
    const neu = sport && neuesSeit(sport)
    if (neu) melde.current(neu.text, neu.unten)
  }, [sport])
  useEffect(() => {
    stopp.current = false
    return () => { stopp.current = true }
  }, [])

  async function abrufen() {
    setAbruf('Garmin wird abgerufen…')
    const s = await api('/api/garmin/sync-latest', 'POST')
    let text = s.ok ? 'Garmin ist auf dem neuesten Stand' : 'Garmin ist gerade nicht erreichbar'
    let weiter = s.ok
    while (weiter && !stopp.current) {
      const r = await api<{ geholt: number; fehlend: number; fehler: number }>('/api/sport/strecken', 'POST')
      if (!r.ok || (r.daten.fehlend && !r.daten.geholt)) text = 'Einige Strecken fehlen noch. Versuch es später nochmal.'
      weiter = r.ok && r.daten.fehlend > 0 && r.daten.geholt > 0
      if (weiter && r.ok) setAbruf(`Noch ${r.daten.fehlend} Strecken…`)
    }
    await Promise.all([laden(), strecken.laden()])
    if (stopp.current) return
    setAbruf('')
    onMeldung(text)
  }

  const mitStrecke = new Set(strecken.antwort?.strecken.map((s) => s.id))
  const erreicht = (sport?.erfolge ?? []).filter((e) => e.am).sort((a, b) => (b.am ?? '').localeCompare(a.am ?? ''))
  const naechste = (sport?.erfolge ?? []).filter((e) => !e.am).sort((a, b) => b.anteil - a.anteil)
  return (
    <>
      <div className="g-reihe">
        <button type="button" className="g-knopf pink" disabled={!!abruf} onClick={() => void abrufen()}>{abruf || 'Garmin abrufen'}</button>
      </div>
      {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
      {!sport && !fehler && <p className="g-matt">Sportdaten werden geladen…</p>}
      {sport && <Wochenquests daten={sport} />}
      {sport && (
        <div>
          <h2>Level</h2>
          {sport.faehigkeiten.map((f) => (
            <div key={f.art} className="g-stufe">
              <div><b>{f.name}</b><span>Level {f.level}</span></div>
              <Balken anteil={f.anteil} farbe={SPORT_FARBE[f.art]} />
              <small>Noch {dauer(f.fehltMin)} bis Level {f.level + 1}{f.zuletzt && `, zuletzt ${datum(f.zuletzt)}`}</small>
            </div>
          ))}
        </div>
      )}
      <div>
        <h2>Strecken auf der Karte</h2>
        {strecken.fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{strecken.fehler}</p><button type="button" className="g-knopf" onClick={() => void strecken.laden()}>Nochmal</button></div>}
        {!strecken.antwort && !strecken.fehler && <p className="g-matt g-tagesquest">Strecken werden geladen…</p>}
        {strecken.geo && strecken.antwort && (
          <div className="g-strecken">
            <div className="g-status" role="group" aria-label="Zeitraum">
              {(Object.keys(ZEITRAEUME) as Zeitraum[]).map((z) => <button key={z} type="button" aria-pressed={z === zeitraum} onClick={() => { onWahl(null); onZeitraum(z) }}>{ZEITRAEUME[z]}</button>)}
            </div>
            <p className="g-legende">
              {(['rad', 'laufen', 'schwimmen'] as const).map((a) => <span key={a} style={{ '--f': SPORT_FARBE[a] } as React.CSSProperties}>{{ rad: 'Rad', laufen: 'Laufen', schwimmen: 'Schwimmen' }[a]}</span>)}
            </p>
            <p><b>{strecken.geo.km2.toLocaleString('de-DE')} km²</b> entdeckt. Gelb ist alles, wo du schon unterwegs warst.</p>
            {strecken.antwort.fehlend > 0 && <p className="g-matt klein">{strecken.antwort.fehlend} Strecken sind noch nicht geladen.</p>}
          </div>
        )}
      </div>
      {sport && (
        <div>
          <h2>Zuletzt</h2>
          {!sport.letzte.length && <p className="g-matt g-tagesquest">Noch keine Aktivitäten von Garmin.</p>}
          {sport.letzte.map((a) => {
            const gps = mitStrecke.has(a.id)
            return (
              <button key={a.id} type="button" className={`g-zeile g-termin${a.id === wahl ? ' an' : ''}`} disabled={!gps} aria-pressed={gps ? a.id === wahl : undefined} onClick={() => onWahl(a.id === wahl ? null : a.id)}>
                <time>{datum(a.tag)}</time>
                <span className="name">{typName(a.typ)}<small>{[a.km ? `${a.km.toLocaleString('de-DE', { maximumFractionDigits: 1 })} km` : '', a.min ? dauer(a.min) : ''].filter(Boolean).join(', ')}</small></span>
                {gps && <small>Strecke</small>}
              </button>
            )
          })}
        </div>
      )}
      {sport && sport.geplant.length > 0 && (
        <div>
          <h2>Nächste 7 Tage</h2>
          {sport.geplant.map((g) => <p key={g.id} className="g-tagesquest">{datum(g.date)} {g.title}{g.duration_min ? `, ${dauer(g.duration_min)}` : ''}</p>)}
        </div>
      )}
      {sport && (
        <div>
          <h2>Nächste Erfolge</h2>
          {naechste.slice(0, 4).map((e) => (
            <div key={e.id} className="g-stufe">
              <div><b>{e.titel}</b><span>{Math.floor(e.anteil * 100)} %</span></div>
              <Balken anteil={e.anteil} farbe="var(--gelb)" />
            </div>
          ))}
          <h2>Erreicht <span>{erreicht.length}</span></h2>
          {erreicht.map((e) => <p key={e.id} className="g-erfolg"><span>{e.titel}</span><small>{e.am && datum(e.am, true)}</small></p>)}
        </div>
      )}
      <div className="g-reihe">
        <Link className="g-knopf" href="/training">Trainingsplan</Link>
        <Link className="g-knopf" href="/analyse">Analyse</Link>
      </div>
    </>
  )
}
