import { useCallback, useEffect, useMemo, useState } from 'react'
import type { SportArt, SportDaten, StreckenAntwort } from '@/lib/types'
import { api } from './daten'

export const SPORT_FARBE: Record<SportArt, string> = { schwimmen: '#3ff0dc', rad: '#f7a56b', laufen: '#f27ba5', kraft: '#b7c0fb' }
export const ZEITRAEUME = { monat: '30 Tage', jahr: 'Dieses Jahr', alle: 'Alle' } as const
export type Zeitraum = keyof typeof ZEITRAEUME

/** Was die Karte im Bereich Sport zeigt. */
export type SportKarte = { linien: GeoJSON.FeatureCollection; gebiet: GeoJSON.FeatureCollection; ab: string; wahl: number | null } | null

export function useSport(an: boolean) {
  const [sport, setSport] = useState<SportDaten | null>(null)
  const [fehler, setFehler] = useState('')
  const laden = useCallback(async () => {
    const r = await api<SportDaten>('/api/sport')
    if (r.ok) setSport(r.daten)
    setFehler(r.ok ? '' : r.fehler)
  }, [])
  useEffect(() => {
    if (!an) return
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [an, laden])
  return { sport, fehler, laden }
}

// Entdecktes Gebiet: Kacheln von rund 500 m, durch die eine Strecke führt.
const HOCH = 0.0045
const BREIT = 0.0067
const KACHEL_KM2 = 0.25

function gebietAus(strecken: StreckenAntwort['strecken']) {
  const kacheln = new Set<string>()
  for (const { linie } of strecken) {
    linie.forEach(([lng, lat], i) => {
      const [vLng, vLat] = linie[Math.max(0, i - 1)]
      // Zwischenpunkte, weil gerade Abschnitte mehrere Kacheln lang sein können.
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(lng - vLng) / BREIT, Math.abs(lat - vLat) / HOCH) * 3))
      for (let k = 1; k <= n; k++) kacheln.add(`${Math.floor((vLng + ((lng - vLng) * k) / n) / BREIT)},${Math.floor((vLat + ((lat - vLat) * k) / n) / HOCH)}`)
    })
  }
  const polygone = [...kacheln].map((s) => {
    const [x, y] = s.split(',').map(Number)
    const [w, o, sued, nord] = [x * BREIT, (x + 1) * BREIT, y * HOCH, (y + 1) * HOCH]
    return [[[w, sued], [o, sued], [o, nord], [w, nord], [w, sued]]]
  })
  const daten: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: polygone } }] }
  return { daten, km2: Math.round(kacheln.size * KACHEL_KM2) }
}

/** Erster Tag des Zeitraums. */
export const abTag = (z: Zeitraum) =>
  z === 'alle' ? '' : z === 'jahr' ? `${new Date().getFullYear()}-01-01` : new Date(Date.now() - 30 * 86_400_000).toLocaleDateString('en-CA')

/** Mit `ab` (JJJJ-MM-TT) kommen nur neuere Strecken, das hält die Startseite schnell. */
export function useStrecken(an: boolean, ab = '') {
  const [antwort, setAntwort] = useState<StreckenAntwort | null>(null)
  const [fehler, setFehler] = useState('')
  const laden = useCallback(async () => {
    const r = await api<StreckenAntwort>(`/api/sport/strecken${ab ? `?ab=${ab}` : ''}`)
    if (r.ok) setAntwort(r.daten)
    setFehler(r.ok ? '' : r.fehler)
  }, [ab])
  useEffect(() => {
    if (!an) return
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [an, laden])
  const geo = useMemo(() => {
    if (!antwort) return null
    const linien: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: antwort.strecken.map((s) => ({ type: 'Feature', properties: { id: s.id, tag: s.tag, art: s.art ?? '' }, geometry: { type: 'LineString', coordinates: s.linie } })),
    }
    const g = gebietAus(antwort.strecken)
    return { linien, gebiet: g.daten, km2: g.km2 }
  }, [antwort])
  return { antwort, geo, fehler, laden }
}
