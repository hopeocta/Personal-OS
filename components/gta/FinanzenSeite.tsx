'use client'

import { useCallback, useEffect, useState } from 'react'
import { MarktSignalsCard } from '@/components/dashboard/MarktSignalsCard'
import { api } from '@/components/jobsuche/daten'
import type { MarktSignal } from '@/lib/types'
import { Seite } from './Rahmen'

type Uebersicht = {
  stand: string | null
  monthsInData: number
  monthTotals: Record<string, number>
  baselineByMonth: Record<string, number>
  einmaligByMonth: Record<string, number>
  categoryTotals: Record<string, number>
  baselineMonthlyAvg: number
  einmaligAllTimeAvg: number
  foodGroceriesMonthlyAvg: number
  recurring: { label: string; category: string; monthlyAvg: number; months: number }[]
  recentTransactions: { date: string; description: string; amount_eur: number; category: string | null }[]
}

const GRUND = '#3fe0c5'
const EINMAL = '#f7a56b'
const euro = (n: number, stellen = 0) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: stellen, maximumFractionDigits: stellen })
const datum = (tag: string) => new Date(`${tag}T12:00:00`).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
const monatName = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString('de-DE', { month: 'short', year: '2-digit' })
const farbe = (f: string) => ({ '--f': f }) as React.CSSProperties
const tageSeit = (tag: string) => Math.floor((Date.now() - Date.parse(tag)) / 86_400_000)

export function FinanzenSeite({ signale }: { signale: MarktSignal[] }) {
  const [monate, setMonate] = useState(6)
  const [daten, setDaten] = useState<Uebersicht | null>(null)
  const [alt, setAlt] = useState(0)
  const [fehler, setFehler] = useState('')
  const laden = useCallback(async () => {
    const r = await api<Uebersicht>(`/api/finanzen/summary?months=${monate}`)
    setFehler(r.ok ? '' : r.fehler)
    if (!r.ok) return
    setDaten(r.daten)
    setAlt(r.daten.stand ? tageSeit(r.daten.stand) : 0)
  }, [monate])
  useEffect(() => {
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [laden])

  const liste = Object.keys(daten?.monthTotals ?? {}).sort()
  const hoechster = Math.max(1, ...Object.values(daten?.monthTotals ?? {}))
  const kategorien = Object.entries(daten?.categoryTotals ?? {}).sort((a, b) => b[1] - a[1])
  const letzter = liste[liste.length - 1]

  return (
    <Seite titel="Finanzen" text={daten?.stand ? `Umsätze von Revolut, Stand ${datum(daten.stand)}.` : 'Umsätze von Revolut.'}>
      {alt > 14 && daten?.stand && (
        <p className="g-hinweis" style={{ marginBottom: 18 }}>Seit dem {datum(daten.stand)} kommen keine neuen Umsätze an. Die Bankfreigabe gilt nur etwa 90 Tage und muss neu bestätigt werden. Die Zahlen hier zeigen die Monate davor.</p>
      )}
      {fehler && <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>}
      {!daten && !fehler && <p className="g-matt">Umsätze werden geladen…</p>}
      {daten && !liste.length && <p className="g-matt">Noch keine Umsätze importiert. Der Abruf läuft am PC über analysis/revolut/auto_sync.py.</p>}
      <div className="g-raster">
        {daten && liste.length > 0 && (
          <>
            <section className="g-kasten b3" style={farbe(GRUND)}><h2>Grundlast</h2><p className="g-zahl">{euro(daten.baselineMonthlyAvg)}</p><small className="g-matt">im Monat für Fixkosten, Einkäufe und Essen</small></section>
            <section className="g-kasten b3" style={farbe(EINMAL)}><h2>Einmaliges</h2><p className="g-zahl">{euro(daten.einmaligAllTimeAvg)}</p><small className="g-matt">im Monat, Schnitt aus {daten.monthsInData} Monaten</small></section>
            <section className="g-kasten b3" style={farbe('#8be3a0')}><h2>Essen</h2><p className="g-zahl">{euro(daten.foodGroceriesMonthlyAvg)}</p><small className="g-matt">im Monat für Supermarkt und Restaurants</small></section>
            <section className="g-kasten b3" style={farbe('#f3c14b')}><h2>{monatName(letzter)}</h2><p className="g-zahl">{euro(daten.monthTotals[letzter] ?? 0)}</p><small className="g-matt">letzter Monat mit Umsätzen</small></section>

            <section className="g-kasten b7">
              <h2>Ausgaben pro Monat</h2>
              <div className="g-status" role="group" aria-label="Zeitraum" style={{ marginBottom: 14 }}>
                {[3, 6, 12].map((m) => <button key={m} type="button" aria-pressed={m === monate} onClick={() => setMonate(m)}>{m} Monate</button>)}
              </div>
              <div className="g-monate">
                {liste.map((m) => {
                  const [g, e] = [daten.baselineByMonth[m] ?? 0, daten.einmaligByMonth[m] ?? 0]
                  return (
                    <div key={m} title={`Grundlast ${euro(g)}, einmalig ${euro(e)}`}>
                      <span>{euro(g + e)}</span>
                      <i style={{ height: `${((g + e) / hoechster) * 78}%` }}><span style={{ ...farbe(EINMAL), flex: e }} /><span style={{ ...farbe(GRUND), flex: g }} /></i>
                      <small className="g-matt">{monatName(m)}</small>
                    </div>
                  )
                })}
              </div>
              <p className="g-legende" style={{ marginTop: 12 }}><span style={farbe(GRUND)}>Grundlast</span><span style={farbe(EINMAL)}>Einmalig</span></p>
            </section>
            <section className="g-kasten b5" style={farbe('#f27ba5')}>
              <h2>Wofür</h2>
              {kategorien.map(([name, summe]) => (
                <div key={name} className="g-stufe">
                  <div><b>{name}</b><span>{euro(summe)}</span></div>
                  <span className="g-balken"><span style={{ width: `${(summe / Math.max(1, kategorien[0][1])) * 100}%`, background: 'var(--pink)' }} /></span>
                </div>
              ))}
            </section>
            <section className="g-kasten b6">
              <h2>Letzte Umsätze</h2>
              <table className="g-tab">
                <thead><tr><th>Datum</th><th>Wofür</th><th className="zahl">Betrag</th></tr></thead>
                <tbody>{daten.recentTransactions.map((t, i) => (
                  <tr key={i}><td style={{ whiteSpace: 'nowrap' }}>{datum(t.date)}</td><td>{t.description}{t.category && <><br /><small className="g-matt">{t.category}</small></>}</td><td className="zahl" style={{ color: t.amount_eur > 0 ? 'var(--cash)' : undefined }}>{euro(t.amount_eur, 2)}</td></tr>
                ))}</tbody>
              </table>
            </section>
            <section className="g-kasten b6">
              <h2>Fixkosten</h2>
              {daten.recurring.length === 0 && <p className="g-matt">Noch keine erkannt. Dafür braucht es mehrere Monate mit demselben Händler.</p>}
              {daten.recurring.length > 0 && <table className="g-tab">
                <thead><tr><th>Händler</th><th className="zahl">Im Monat</th></tr></thead>
                <tbody>{daten.recurring.map((r) => <tr key={r.label}><td>{r.label}<br /><small className="g-matt">{r.category}, in {r.months} Monaten</small></td><td className="zahl">{euro(r.monthlyAvg, 2)}</td></tr>)}</tbody>
              </table>}
            </section>
          </>
        )}
        <div className="g-alt b12">
          {signale[0] && <p className="g-matt" style={{ marginBottom: 8 }}>Neuestes Marktsignal vom {datum(signale[0].date)}. Keine Anlageempfehlung.</p>}
          <MarktSignalsCard signals={signale} />
        </div>
      </div>
    </Seite>
  )
}
