'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { api } from '@/components/jobsuche/daten'
import { Tagesquests } from '@/components/jobsuche/Tagesquests'
import { mitDatum, naechsteTage } from '@/components/jobsuche/woche'
import { localDateKey } from '@/lib/dateUtils'
import type { TerminWoche } from '@/lib/types'
import { MCard } from './MCard'

const KURZ = 4

/** Termine der nächsten sieben Tage, dieselben wie auf der Karte. */
export function MTermine() {
  const [woche, setWoche] = useState<(TerminWoche & { heute: string }) | null>(null)
  const [fehler, setFehler] = useState('')
  const [alle, setAlle] = useState(false)
  const laden = useCallback(async () => {
    const tage = naechsteTage(localDateKey())
    const r = await api<TerminWoche>(`/api/termine?von=${tage[0]}&bis=${tage[6]}`)
    setFehler(r.ok ? '' : r.fehler)
    if (r.ok) setWoche({ ...r.daten, heute: tage[0] })
  }, [])
  useEffect(() => {
    // Auch beim Zurückkehren in die App, damit neue Termine (z. B. aus Telegram) gleich dastehen.
    const sichtbar = () => { if (!document.hidden) void laden() }
    const id = setTimeout(() => void laden())
    document.addEventListener('visibilitychange', sichtbar)
    return () => { clearTimeout(id); document.removeEventListener('visibilitychange', sichtbar) }
  }, [laden])

  const termine = woche?.termine ?? []
  return (
    <MCard label="Nächste 7 Tage" farbe="#f27ba5">
      {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
      {!woche && !fehler && <p className="g-matt">Termine werden geladen…</p>}
      {woche && !termine.length && <p className="g-matt">Nichts geplant.</p>}
      {woche && termine.slice(0, alle ? undefined : KURZ).map((t) => <p key={t.id} className="g-tagesquest" style={t.wichtig ? { color: 'var(--gelb)' } : undefined}>{mitDatum(t, woche.heute)}</p>)}
      <div className="g-reihe" style={{ marginTop: 8 }}>
        {!alle && termine.length > KURZ && <button type="button" className="g-knopf" onClick={() => setAlle(true)}>Alle {termine.length}</button>}
        <Link className="g-knopf" href="/?desktop=1">Auf der Karte</Link>
        <Link className="g-knopf" href="/kalender">Kalender</Link>
      </div>
    </MCard>
  )
}

export function MTagesquests() {
  const [meldung, setMeldung] = useState('')
  return (
    <section className="g-kasten" style={{ '--f': '#f3c14b' } as React.CSSProperties}>
      <Tagesquests onMeldung={setMeldung} />
      {meldung && <p className="g-fehler" role="alert">{meldung}</p>}
    </section>
  )
}
