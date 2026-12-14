'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '@/components/jobsuche/daten'
import { TerminFenster } from '@/components/jobsuche/TerminFenster'
import { amTag, ausTermin, langerTag, naechsteTage, neuerTermin, ortVon, type TerminEntwurf } from '@/components/jobsuche/woche'
import { localDateKey } from '@/lib/dateUtils'
import type { JobOrt, Termin, TerminWoche } from '@/lib/types'
import { Seite } from './Rahmen'

type Ansicht = 'monat' | 'woche'
const QUELLE = { google: '', garmin: 'Garmin', training: 'Trainingsplan' } as const
const mittag = (tag: string) => new Date(`${tag}T12:00:00`)
const key = (d: Date) => d.toLocaleDateString('en-CA')
const plus = (tag: string, n: number) => {
  const d = mittag(tag)
  d.setDate(d.getDate() + n)
  return key(d)
}
const montagVon = (tag: string) => plus(tag, -((mittag(tag).getDay() + 6) % 7))
const tagMonat = (tag: string) => mittag(tag).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })
/** Alle Tage, die das Raster zeigt, immer ganze Wochen. */
function raster(anker: string, ansicht: Ansicht): string[] {
  if (ansicht === 'woche') return naechsteTage(montagVon(anker), 7)
  const start = montagVon(`${anker.slice(0, 7)}-01`)
  const ende = new Date(Number(anker.slice(0, 4)), Number(anker.slice(5, 7)), 0, 12)
  const tage = Math.round((ende.getTime() - mittag(start).getTime()) / 86_400_000) + 1
  return naechsteTage(start, Math.ceil(tage / 7) * 7)
}

export function KalenderSeite({ orte }: { orte: JobOrt[] }) {
  const [heute, setHeute] = useState('')
  const [tag, setTag] = useState('')
  const [ansicht, setAnsicht] = useState<Ansicht>('monat')
  const [daten, setDaten] = useState<(TerminWoche & { ab: string }) | null>(null)
  const [fehler, setFehler] = useState('')
  const [entwurf, setEntwurf] = useState<TerminEntwurf | null>(null)
  const [meldung, setMeldung] = useState('')

  const tage = useMemo(() => (tag ? raster(tag, ansicht) : []), [tag, ansicht])
  const [ab, bis] = [tage[0] ?? '', tage[tage.length - 1] ?? '']
  const laden = useCallback(async () => {
    if (!ab) return
    const r = await api<TerminWoche>(`/api/termine?von=${ab}&bis=${bis}`)
    setFehler(r.ok ? '' : r.fehler)
    if (r.ok) setDaten({ ...r.daten, ab: `${ab}${bis}` })
  }, [ab, bis])
  // Der heutige Tag steht erst im Browser fest, der Server läuft in UTC.
  useEffect(() => {
    const id = setTimeout(() => { const h = localDateKey(); setHeute(h); setTag(h) })
    return () => clearTimeout(id)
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

  const laedt = !fehler && daten?.ab !== `${ab}${bis}`
  const termine = daten?.termine ?? []
  const imTag = tag ? amTag(termine, tag) : []
  const blaettern = (n: number) => {
    if (ansicht === 'woche') return setTag(plus(tag, 7 * n))
    setTag(key(new Date(Number(tag.slice(0, 4)), Number(tag.slice(5, 7)) - 1 + n, 1, 12)))
  }
  const titel = !tag ? '' : ansicht === 'monat' ? mittag(tag).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) : `${tagMonat(ab)} bis ${tagMonat(bis)}`
  const oeffne = (t: Termin) => {
    if (t.aenderbar && daten?.schreibbar) setEntwurf(ausTermin(t, ortVon(t, orte)))
    else setMeldung(t.quelle === 'google' ? 'Dieser Termin lässt sich hier nur ansehen' : `Kommt aus ${t.quelle === 'garmin' ? 'Garmin' : 'deinem Trainingsplan'} und wird dort geändert`)
  }
  const zeigen = ansicht === 'monat' ? 4 : 20

  return (
    <Seite titel="Kalender" text="Google-Kalender, Garmin und Trainingsplan zusammen.">
      <div className="g-raster">
        <section className="g-kasten b8" aria-busy={laedt}>
          <div className="g-kal-kopf">
            <h2 style={{ marginBottom: 0 }}>{titel}</h2>
            {laedt && <small className="g-matt">lädt…</small>}
            <div className="g-status" role="group" aria-label="Ansicht">
              {(['monat', 'woche'] as const).map((a) => <button key={a} type="button" aria-pressed={a === ansicht} onClick={() => setAnsicht(a)}>{a === 'monat' ? 'Monat' : 'Woche'}</button>)}
            </div>
            <div className="g-reihe">
              <button type="button" className="g-knopf" aria-label="Zurück" onClick={() => blaettern(-1)}>‹</button>
              <button type="button" className="g-knopf" onClick={() => setTag(heute)}>Heute</button>
              <button type="button" className="g-knopf" aria-label="Weiter" onClick={() => blaettern(1)}>›</button>
            </div>
          </div>
          {fehler && <div className="g-reihe" style={{ marginBottom: 12 }}><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
          <div className={`g-kal${ansicht === 'woche' ? ' woche' : ''}`}>
            {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => <b key={d}>{d}</b>)}
            {tage.map((t) => {
              const liste = amTag(termine, t)
              const klasse = [t === heute && 'heute', ansicht === 'monat' && t.slice(0, 7) !== tag.slice(0, 7) && 'fern'].filter(Boolean).join(' ')
              return (
                <button key={t} type="button" aria-pressed={t === tag} aria-label={`${langerTag(t)}, ${liste.length} Termine`} className={klasse} onClick={() => setTag(t)}>
                  <strong>{Number(t.slice(8))}</strong>
                  {liste.length > 0 && <span className="g-kal-punkte" />}
                  {liste.slice(0, liste.length > zeigen ? zeigen - 1 : zeigen).map((x) => <small key={x.id} className={x.wichtig ? 'wichtig' : ''}>{x.von && x.tag === t ? `${x.von} ` : ''}{x.titel}</small>)}
                  {liste.length > zeigen && <small className="mehr">{liste.length - zeigen + 1} weitere</small>}
                </button>
              )
            })}
          </div>
        </section>
        <section className="g-kasten" style={{ '--f': '#f27ba5' } as React.CSSProperties}>
          <h2>{tag && langerTag(tag)}</h2>
          <div className="g-reihe" style={{ marginBottom: 10 }}><button type="button" className="g-knopf pink" disabled={!daten?.schreibbar || !tag} onClick={() => setEntwurf(neuerTermin(tag))}>Neuer Termin</button></div>
          {!laedt && !fehler && !imTag.length && <p className="g-matt">Nichts geplant.</p>}
          {imTag.map((t) => (
            <button key={t.id} type="button" className="g-zeile g-termin" onClick={() => oeffne(t)}>
              <time>{t.von === null ? 'ganztags' : t.tag === tag ? t.von : 'läuft'}</time>
              {t.wichtig && <span className="g-punkt" title="Wichtig" />}
              <span className="name">{t.titel}{(t.ort || QUELLE[t.quelle]) && <small>{[ortVon(t, orte)?.name ?? t.ort, QUELLE[t.quelle]].filter(Boolean).join(', ')}</small>}</span>
            </button>
          ))}
          {daten?.hinweis && <p className="g-matt" style={{ marginTop: 14 }}>{daten.hinweis}</p>}
        </section>
      </div>
      {entwurf && (
        <TerminFenster
          key={entwurf.id ?? 'neu'} entwurf={entwurf} orte={orte} onAendern={setEntwurf} onZu={() => setEntwurf(null)}
          onFertig={(text, am) => { setEntwurf(null); setMeldung(text); if (am) setTag(am); void laden() }}
        />
      )}
      {meldung && <div className="g-meldung" role="status">{meldung}</div>}
    </Seite>
  )
}
