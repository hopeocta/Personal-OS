'use client'

import { useCallback, useEffect, useState } from 'react'
import { localDateKey } from '@/lib/dateUtils'
import type { RecurringTaskStatus } from '@/lib/types'
import { api } from './daten'

/** Fällige wiederkehrende Aufgaben, höchstens drei auf einmal. */
export function Tagesquests({ onMeldung }: { onMeldung: (text: string) => void }) {
  const [aufgaben, setAufgaben] = useState<RecurringTaskStatus[] | null>(null)
  const [fehler, setFehler] = useState('')
  const [laeuft, setLaeuft] = useState(false)
  const heute = localDateKey()

  const laden = useCallback(async () => {
    const r = await api<RecurringTaskStatus[]>('/api/tasks')
    if (r.ok) setAufgaben(r.daten)
    setFehler(r.ok ? '' : 'Tagesquests konnten nicht geladen werden')
  }, [])
  useEffect(() => {
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [laden])

  async function hake(a: RecurringTaskStatus) {
    setLaeuft(true)
    const r = await api('/api/tasks', 'POST', { id: a.id, done: a.due })
    setLaeuft(false)
    if (!r.ok) return onMeldung('Tagesquest konnte nicht gespeichert werden')
    await laden()
  }

  // Erledigtes von heute bleibt zum Zurücknehmen stehen.
  const liste = aufgaben && [...aufgaben.filter((a) => a.due).slice(0, 3), ...aufgaben.filter((a) => !a.due && a.last_done === heute)]
  return (
    <div>
      <h2>Tagesquests</h2>
      {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
      {!liste && !fehler && <p className="g-matt g-tagesquest">Wird geladen…</p>}
      {liste?.length === 0 && <p className="g-matt g-tagesquest">Heute ist nichts fällig.</p>}
      {liste?.map((a) => <label key={a.id} className="g-haken g-tagesquest"><input type="checkbox" checked={!a.due} disabled={laeuft} onChange={() => void hake(a)} />{a.name}</label>)}
    </div>
  )
}
