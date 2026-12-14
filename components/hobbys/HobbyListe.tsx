import Link from 'next/link'
import type { HobbyProjekt, JobOrt } from '@/lib/types'
import { HOBBYS, montag, offen, type useProjekte } from './daten'

/** Kurzfassung der Hobby-Projekte für die Karte. Bearbeitet wird auf /hobbys. */
export function HobbyListe({ daten, orte, onOrt }: { daten: ReturnType<typeof useProjekte>; orte: JobOrt[]; onOrt: (id: string) => void }) {
  const { projekte, fehler, laden } = daten
  const woche = montag()
  const laufend = (projekte ?? []).filter(offen)
  const zeile = (p: HobbyProjekt) => {
    const ort = orte.find((o) => o.id === p.ort_id)
    const inhalt = <span className="name">{p.titel}<small>{HOBBYS[p.hobby].phasen[p.phase][0]}{p.naechster_schritt && `: ${p.naechster_schritt}`}</small>{ort && <small>{ort.name}</small>}</span>
    return ort
      ? <button key={p.id} type="button" className="g-zeile" onClick={() => onOrt(ort.id)}>{inhalt}</button>
      : <Link key={p.id} href="/hobbys" className="g-zeile">{inhalt}</Link>
  }
  const [jetzt, rest] = [laufend.filter((p) => p.woche === woche), laufend.filter((p) => p.woche !== woche)]
  return (
    <>
      <div className="g-reihe"><Link className="g-knopf pink" href="/hobbys">Projekte</Link><Link className="g-knopf" href="/hobbys/kochen">Kochen</Link><Link className="g-knopf" href="/hobbys/sounds">Sounds</Link></div>
      {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
      {!projekte && !fehler && <p className="g-matt">Projekte werden geladen…</p>}
      {projekte && !laufend.length && <p className="g-matt">Noch kein laufendes Projekt. Unter „Projekte“ hältst du die erste Idee fest.</p>}
      {jetzt.length > 0 && <div><h2>Diese Woche</h2>{jetzt.map(zeile)}</div>}
      {rest.length > 0 && <div><h2>Laufend</h2>{rest.map(zeile)}</div>}
    </>
  )
}
