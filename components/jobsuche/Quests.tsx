'use client'

import { useCallback, useEffect, useState } from 'react'
import { localDateKey } from '@/lib/dateUtils'
import type { JobOrt, Quest, RecurringTaskStatus } from '@/lib/types'
import { api } from './daten'

type Entwurf = { id: string | null; titel: string; schritte: string; faellig: string; ort_id: string; wichtig: boolean }
const LEER: Entwurf = { id: null, titel: '', schritte: '', faellig: '', ort_id: '', wichtig: false }
const datum = (tag: string) => `${tag.slice(8, 10)}.${tag.slice(5, 7)}.`

/** Missionen mit Schritten und die fälligen wiederkehrenden Aufgaben. */
export function Quests({ orte, onOrt, onErfuellt, onMeldung }: {
  orte: JobOrt[]
  onOrt: (id: string) => void
  onErfuellt: (titel: string) => void
  onMeldung: (text: string) => void
}) {
  const [quests, setQuests] = useState<Quest[] | null>(null)
  const [aufgaben, setAufgaben] = useState<RecurringTaskStatus[]>([])
  const [fehler, setFehler] = useState('')
  const [offen, setOffen] = useState<string | null>(null)
  const [entwurf, setEntwurf] = useState<Entwurf | null>(null)
  const [laeuft, setLaeuft] = useState(false)
  const heute = localDateKey()

  const laden = useCallback(async () => {
    const [q, a] = await Promise.all([api<Quest[]>('/api/quests'), api<RecurringTaskStatus[]>('/api/tasks')])
    if (q.ok) {
      setQuests(q.daten)
      setOffen((o) => o ?? q.daten.find((x) => !x.erledigt_am)?.id ?? null)
    }
    if (a.ok) setAufgaben(a.daten)
    setFehler(!q.ok ? q.fehler : !a.ok ? 'Tagesquests konnten nicht geladen werden' : '')
  }, [])
  useEffect(() => {
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [laden])

  async function aendere(q: Quest, body: { schritte?: Quest['schritte']; erledigt?: boolean }) {
    if (laeuft) return
    setLaeuft(true)
    const r = await api<Quest>(`/api/quests/${q.id}`, 'PATCH', body)
    setLaeuft(false)
    if (!r.ok) return onMeldung(r.fehler)
    setQuests((l) => l && l.map((x) => (x.id === q.id ? r.daten : x)))
    if (r.daten.erledigt_am && !q.erledigt_am) onErfuellt(q.titel)
  }
  function hake(q: Quest, nr: number) {
    const schritte = q.schritte.map((s, i) => (i === nr ? { ...s, erledigt: !s.erledigt } : s))
    void aendere(q, { schritte, erledigt: schritte.every((s) => s.erledigt) })
  }

  async function speichere() {
    if (!entwurf) return
    const alt = quests?.find((q) => q.id === entwurf.id)
    // Haken und Links bleiben an Schritten, deren Text gleich geblieben ist.
    const schritte = entwurf.schritte.split('\n').map((t) => t.trim()).filter(Boolean)
      .map((text) => alt?.schritte.find((s) => s.text === text) ?? { text, erledigt: false, url: null })
    const body = { titel: entwurf.titel, schritte, faellig: entwurf.faellig, ort_id: entwurf.ort_id, wichtig: entwurf.wichtig }
    setLaeuft(true)
    const r = await api<Quest>(entwurf.id ? `/api/quests/${entwurf.id}` : '/api/quests', entwurf.id ? 'PATCH' : 'POST', body)
    setLaeuft(false)
    if (!r.ok) return onMeldung(r.fehler)
    setEntwurf(null)
    setOffen(r.daten.id)
    await laden()
  }
  async function loesche(q: Quest) {
    if (!window.confirm(`„${q.titel}“ endgültig löschen?`)) return
    const r = await api(`/api/quests/${q.id}`, 'DELETE')
    if (!r.ok) return onMeldung(r.fehler)
    setQuests((l) => l && l.filter((x) => x.id !== q.id))
  }
  async function aufgabe(a: RecurringTaskStatus) {
    setLaeuft(true)
    const r = await api('/api/tasks', 'POST', { id: a.id, done: a.due })
    setLaeuft(false)
    if (!r.ok) return onMeldung(r.fehler)
    await laden()
  }

  if (entwurf) {
    return (
      <form className="g-quest-form" onSubmit={(e) => { e.preventDefault(); void speichere() }}>
        <label className="g-feld">Was ist zu tun?<input required autoFocus value={entwurf.titel} onChange={(e) => setEntwurf({ ...entwurf, titel: e.target.value })} /></label>
        <label className="g-feld">Schritte, einer pro Zeile<textarea rows={5} value={entwurf.schritte} onChange={(e) => setEntwurf({ ...entwurf, schritte: e.target.value })} /></label>
        <label className="g-feld">Bis wann<input type="date" value={entwurf.faellig} onChange={(e) => setEntwurf({ ...entwurf, faellig: e.target.value })} /></label>
        <label className="g-feld">Ort auf der Karte
          <select value={entwurf.ort_id} onChange={(e) => setEntwurf({ ...entwurf, ort_id: e.target.value })}>
            <option value="">Kein Ort</option>
            {orte.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
        <label className="g-haken"><input type="checkbox" checked={entwurf.wichtig} onChange={(e) => setEntwurf({ ...entwurf, wichtig: e.target.checked })} />Hauptmission</label>
        <div className="g-reihe">
          <button type="submit" className="g-knopf pink" disabled={laeuft}>{laeuft ? 'Speichert…' : 'Speichern'}</button>
          <button type="button" className="g-knopf" onClick={() => setEntwurf(null)}>Abbrechen</button>
        </div>
      </form>
    )
  }

  const karte = (q: Quest) => {
    const fertig = q.schritte.filter((s) => s.erledigt).length
    const ort = orte.find((o) => o.id === q.ort_id)
    const spaet = !!q.faellig && q.faellig < heute && !q.erledigt_am
    return (
      <article key={q.id} className={`g-quest${q.erledigt_am ? ' fertig' : ''}`}>
        <button type="button" className="g-quest-kopf" aria-expanded={offen === q.id} onClick={() => { setOffen(offen === q.id ? null : q.id); if (ort && offen !== q.id) onOrt(ort.id) }}>
          <b>{q.titel}</b>
          <small className={spaet ? 'spaet' : ''}>
            {[q.schritte.length > 0 && `${fertig} von ${q.schritte.length}`, q.faellig && !q.erledigt_am && `${spaet ? 'überfällig seit' : 'bis'} ${datum(q.faellig)}`].filter(Boolean).join(', ')}
          </small>
          {q.schritte.length > 0 && <i><span style={{ width: `${(fertig / q.schritte.length) * 100}%` }} /></i>}
        </button>
        {offen === q.id && (
          <div className="g-quest-inhalt">
            {q.notiz && <p>{q.notiz}</p>}
            {q.schritte.map((s, i) => (
              <div key={i}>
                <label className="g-haken"><input type="checkbox" checked={s.erledigt} disabled={laeuft} onChange={() => hake(q, i)} /><span>{s.text}</span></label>
                {s.url && <a className="g-link" href={s.url} target="_blank" rel="noreferrer">Öffnen</a>}
              </div>
            ))}
            <div className="g-reihe">
              {q.schritte.length === 0 && <button type="button" className="g-knopf pink" disabled={laeuft} onClick={() => void aendere(q, { erledigt: !q.erledigt_am })}>{q.erledigt_am ? 'Wieder öffnen' : 'Erledigt'}</button>}
              {ort && <button type="button" className="g-knopf" onClick={() => onOrt(ort.id)}>Auf der Karte</button>}
              <button type="button" className="g-knopf" onClick={() => setEntwurf({ id: q.id, titel: q.titel, schritte: q.schritte.map((s) => s.text).join('\n'), faellig: q.faellig ?? '', ort_id: q.ort_id ?? '', wichtig: q.wichtig })}>Ändern</button>
              <button type="button" className="g-link" onClick={() => void loesche(q)}>Löschen</button>
            </div>
          </div>
        )}
      </article>
    )
  }
  const gruppe = (titel: string, liste: Quest[]) => liste.length > 0 && <div><h2>{titel} <span>{liste.length}</span></h2>{liste.map(karte)}</div>
  const aktiv = quests?.filter((q) => !q.erledigt_am) ?? []
  // Höchstens drei auf einmal, Erledigtes von heute bleibt zum Zurücknehmen stehen.
  const tages = [...aufgaben.filter((a) => a.due).slice(0, 3), ...aufgaben.filter((a) => !a.due && a.last_done === heute)]

  return (
    <>
      <div className="g-reihe"><button type="button" className="g-knopf pink" onClick={() => setEntwurf(LEER)}>Neue Quest</button></div>
      {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
      {!quests && !fehler && <p className="g-matt">Quests werden geladen…</p>}
      {gruppe('Hauptmissionen', aktiv.filter((q) => q.wichtig))}
      {gruppe('Nebenmissionen', aktiv.filter((q) => !q.wichtig))}
      {quests && !aktiv.length && <p className="g-matt">Keine offene Mission.</p>}
      {tages.length > 0 && (
        <div>
          <h2>Tagesquests</h2>
          {tages.map((a) => <label key={a.id} className="g-haken g-tagesquest"><input type="checkbox" checked={!a.due} disabled={laeuft} onChange={() => void aufgabe(a)} />{a.name}</label>)}
        </div>
      )}
      {gruppe('Erfüllt', quests?.filter((q) => q.erledigt_am) ?? [])}
    </>
  )
}
