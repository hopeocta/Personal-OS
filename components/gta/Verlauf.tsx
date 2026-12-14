'use client'

import { useState } from 'react'
import { useSport } from '@/components/jobsuche/sportDaten'
import type { SportDaten } from '@/lib/types'
import '@/components/jobsuche/jobsuche.css'
import './gta.css'

export type Punkt = { tag: string; wert: number; text: string }
const tagText = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`
const B = 320, H = 110, RAND = 8

/** Eine Linie über die Zeit, älteste Werte zuerst. Darüberfahren oder Tippen zeigt den nächsten Punkt. */
export function Verlauf({ punkte, farbe, name }: { punkte: Punkt[]; farbe: string; name: string }) {
  const [an, setAn] = useState<number | null>(null)
  if (punkte.length < 2) return null
  const zeit = punkte.map((p) => Date.parse(p.tag))
  const [t0, t1] = [zeit[0], zeit[zeit.length - 1]]
  const werte = punkte.map((p) => p.wert)
  const [min, max] = [Math.min(...werte), Math.max(...werte)]
  const x = (i: number) => RAND + ((zeit[i] - t0) / (t1 - t0 || 1)) * (B - 2 * RAND)
  const y = (w: number) => (max === min ? H / 2 : H - RAND - ((w - min) / (max - min)) * (H - 2 * RAND))
  const wahl = Math.min(an ?? punkte.length - 1, punkte.length - 1)
  function zeige(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * B
    let nah = 0
    for (let i = 1; i < punkte.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(nah) - px)) nah = i
    setAn(nah)
  }
  return (
    <figure className="g-verlauf">
      <p aria-live="polite">{tagText(punkte[wahl].tag)}: <b>{punkte[wahl].text}</b></p>
      <svg viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`${name}: von ${punkte[0].text} am ${tagText(punkte[0].tag)} bis ${punkte[punkte.length - 1].text} am ${tagText(punkte[punkte.length - 1].tag)}`} onPointerMove={zeige} onPointerDown={zeige} onPointerLeave={() => setAn(null)}>
        <line x1={0} x2={B} y1={H - 1} y2={H - 1} stroke="#ffffff2b" />
        <line x1={x(wahl)} x2={x(wahl)} y1={0} y2={H} stroke="#ffffff40" />
        <polyline points={punkte.map((p, i) => `${x(i)},${y(p.wert)}`).join(' ')} fill="none" stroke={farbe} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {punkte.length <= 15 && punkte.map((p, i) => <circle key={p.tag + i} cx={x(i)} cy={y(p.wert)} r={3} fill={farbe} />)}
        <circle cx={x(wahl)} cy={y(punkte[wahl].wert)} r={5} fill={farbe} stroke="#26243e" strokeWidth={2} />
      </svg>
      <figcaption><span>{tagText(punkte[0].tag)}</span><span>{tagText(punkte[punkte.length - 1].tag)}</span></figcaption>
    </figure>
  )
}

const zahl = (n: number) => n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const schnitt = (l: SportDaten['rad']) => l.reduce((s, r) => s + r.watt / r.puls, 0) / l.length

/** Indoor-Rad: Watt im Verhältnis zum Puls. Steigt der Wert, schaffst du mehr Leistung bei gleicher Anstrengung. */
export function RadForm({ rad, ohneTitel = false }: { rad: SportDaten['rad']; ohneTitel?: boolean }) {
  const neu = rad.slice(-5), davor = rad.slice(-10, -5)
  const diff = davor.length === 5 ? Math.round((schnitt(neu) / schnitt(davor) - 1) * 100) : null
  return (
    <div className="g-radform">
      {!ohneTitel && <h2>Rad drinnen</h2>}
      {rad.length < 2 ? <p className="g-matt">Noch zu wenige Fahrten mit Watt und Puls.</p> : (
        <>
          {diff !== null && <p><b>{diff === 0 ? 'Gleich geblieben' : `${Math.abs(diff)} % ${diff > 0 ? 'besser' : 'schwächer'}`}</b> in den letzten fünf Fahrten gegenüber den fünf davor.</p>}
          <Verlauf name="Watt pro Pulsschlag" farbe="#f7a56b" punkte={rad.map((r) => ({ tag: r.tag, wert: r.watt / r.puls, text: `${r.watt} Watt bei Puls ${r.puls}` }))} />
          <p className="g-matt klein">Die Linie zeigt Watt geteilt durch Puls. Höher heißt: mehr Leistung bei gleicher Anstrengung. Einzelne Fahrten schwanken, zum Beispiel durch Intervalle oder Hitze.</p>
          <details><summary>Letzte Fahrten</summary>
            {rad.slice(-10).reverse().map((r, i) => <p key={i} className="g-erfolg"><span>{tagText(r.tag)}: {r.watt} Watt, Puls {r.puls}</span><small>{r.min} min, {zahl(r.watt / r.puls)}</small></p>)}
          </details>
        </>
      )}
    </div>
  )
}

/** Mit eigenem Abruf, für das Handy. */
export function RadFormGeladen() {
  const { sport, fehler, laden } = useSport(true)
  if (sport) return <RadForm rad={sport.rad} ohneTitel />
  return fehler
    ? <div className="g-reihe"><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></div>
    : <p className="g-matt">Wird geladen…</p>
}
