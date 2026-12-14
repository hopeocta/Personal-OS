import { useEffect, useState } from 'react'
import type { Route } from './JobKarte'

// Fahrzeiten und Routen vom kostenlosen Dienst der deutschen OpenStreetMap-Community.
export type Art = 'car' | 'bike'
export type Weg = { minuten: number; km: number }

const SCHLUESSEL = 'karte-weg-ok'
const url = (art: Art, was: 'table' | 'route', punkte: string[], query: string) =>
  `https://routing.openstreetmap.de/routed-${art}/${was}/v1/driving/${punkte.join(';')}?${query}`
const km = (meter: number) => Math.round(meter / 100) / 10

export const wegErlaubt = () => localStorage.getItem(SCHLUESSEL) === '1'

/** Einmal fragen, bevor Koordinaten das Dashboard verlassen. */
export function frageWeg(): boolean {
  if (wegErlaubt()) return true
  if (!window.confirm('Für Fahrzeiten und Routen gehen die Koordinaten von deinem Zuhause und den Zielen an den Dienst routing.openstreetmap.de, danach automatisch, sobald du eine Praxis oder einen Tag mit Terminen öffnest. Namen und Adressen gehen nicht mit. Einverstanden?')) return false
  localStorage.setItem(SCHLUESSEL, '1')
  return true
}

async function hole(adresse: string, signal?: AbortSignal) {
  const r = await fetch(adresse, { signal })
  if (!r.ok) throw new Error(`Routing ${r.status}`)
  return r.json()
}

export async function holeRoute(art: Art, ab: string, ziel: string): Promise<Exclude<Route, null>> {
  const [weg] = (await hole(url(art, 'route', [ab, ziel], 'overview=full&geometries=geojson'))).routes
  return { art, linie: weg.geometry, minuten: Math.ceil(weg.duration / 60), km: km(weg.distance) }
}

export const wegKey = (art: Art, ab: string, ziel: string) => `${art};${ab};${ziel}`

/** Fahrzeiten ab `ab` laden und merken. Punkte sind Texte im Format „lng,lat“. */
export function useWege(erlaubt: boolean, ab: string, auto: string[], rad: string[], onFehler: (text: string) => void): Record<string, Weg> {
  const [wege, setWege] = useState<Record<string, Weg>>({})
  const offen = (art: Art, ziele: string[]) => (erlaubt && ab ? ziele.filter((z) => !(wegKey(art, ab, z) in wege)).join(';') : '')
  const offenAuto = offen('car', auto)
  const offenRad = offen('bike', rad)
  useEffect(() => {
    const auftraege = ([['car', offenAuto], ['bike', offenRad]] as [Art, string][]).filter(([, z]) => z)
    if (!auftraege.length) return
    const stopp = new AbortController()
    void Promise.allSettled(auftraege.map(async ([art, text]) => {
      const ziele = text.split(';')
      const d = await hole(url(art, 'table', [ab, ...ziele], 'sources=0&annotations=duration,distance'), stopp.signal)
      return ziele.flatMap((z, i): [string, Weg][] => {
        const [s, m] = [d.durations[0][i + 1], d.distances[0][i + 1]]
        return typeof s === 'number' && typeof m === 'number' ? [[wegKey(art, ab, z), { minuten: Math.ceil(s / 60), km: km(m) }]] : []
      })
    })).then((ergebnisse) => {
      if (stopp.signal.aborted) return
      setWege((w) => ({ ...w, ...Object.fromEntries(ergebnisse.flatMap((e) => (e.status === 'fulfilled' ? e.value : []))) }))
      const fehler = ergebnisse.find((e) => e.status === 'rejected')
      if (fehler) {
        console.error('[wege]', fehler.reason)
        onFehler('Fahrzeiten gerade nicht verfügbar')
      }
    })
    return () => stopp.abort()
  }, [ab, offenAuto, offenRad, onFehler])
  return wege
}
