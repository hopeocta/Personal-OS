'use client'

import { useEffect, useRef, useState } from 'react'
import maplibregl, { type StyleSpecification } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { JobOrt } from '@/lib/types'
import { aussehen, svg, zeichen } from './icons'
import type { OrtTermine } from './woche'
import { SPORT_FARBE, type SportKarte } from './sportDaten'
import type { Art } from './wege'

export type Punkt = { lat: number; lng: number }
export type Route = { art: Art; linie: GeoJSON.LineString; minuten: number; km: number } | null

const MITTE: [number, number] = [11.575, 48.137]
/** 3D-Häuser nur im Raum München, sonst wird es am Handy zäh. */
const imRaumMuenchen = (p: maplibregl.LngLat) => p.lng > 11 && p.lng < 12.2 && p.lat > 47.8 && p.lat < 48.55
const LEER: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }

const strasse = (id: string, klassen: string[], farbe: string, w: number, minzoom = 0) => ({
  id, type: 'line', source: 'o', 'source-layer': 'transportation', minzoom,
  filter: ['in', ['get', 'class'], ['literal', klassen]],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': farbe, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 4, w * 0.15, 8, w, 12, w * 3.2, 16, w * 14] },
})
const flaeche = (id: string, layer: string, klassen: string[], farbe: string) => ({
  id, type: 'fill', source: 'o', 'source-layer': layer,
  filter: ['in', ['get', 'class'], ['literal', klassen]], paint: { 'fill-color': farbe },
})
const linie = { 'line-cap': 'round', 'line-join': 'round' }

const STIL = {
  version: 8,
  projection: { type: 'globe' },
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    o: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
    route: { type: 'geojson', data: LEER },
    gebiet: { type: 'geojson', data: LEER },
    strecken: { type: 'geojson', data: LEER },
  },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#9cc79a' } },
    flaeche('eis', 'landcover', ['ice'], '#eef2fa'),
    flaeche('sand', 'landcover', ['sand'], '#e3d3a0'),
    flaeche('wald', 'landcover', ['wood'], '#74b08e'),
    flaeche('park', 'landcover', ['grass'], '#92c396'),
    flaeche('stadt', 'landuse', ['residential', 'commercial', 'industrial', 'retail', 'suburb', 'neighbourhood'], '#ccd0dc'),
    { id: 'wasser', type: 'fill', source: 'o', 'source-layer': 'water', paint: { 'fill-color': '#3fa8cc' } },
    { id: 'ufer', type: 'line', source: 'o', 'source-layer': 'water', paint: { 'line-color': '#7fd0e4', 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.6, 9, 3] } },
    { id: 'fluss', type: 'line', source: 'o', 'source-layer': 'waterway', filter: ['==', ['get', 'class'], 'river'], paint: { 'line-color': '#3fa8cc', 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.5, 8, 2.5, 14, 9] } },
    { id: 'grenzen', type: 'line', source: 'o', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': '#ffffff', 'line-opacity': 0.7, 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.6, 8, 2] } },
    { id: 'gebiet', type: 'fill', source: 'gebiet', paint: { 'fill-color': '#ffd45e', 'fill-opacity': 0.45, 'fill-antialias': false } },
    strasse('s1', ['minor', 'service'], '#eceef4', 0.2, 11),
    strasse('s2', ['tertiary', 'secondary'], '#f4f5f9', 0.4, 9),
    strasse('s3', ['primary', 'trunk'], '#ffffff', 0.75),
    strasse('a1', ['motorway'], '#a9a8b8', 2.1),
    strasse('a2', ['motorway'], '#fbf3cf', 1.35),
    { id: 'haus', type: 'fill-extrusion', source: 'o', 'source-layer': 'building', minzoom: 12.5, paint: { 'fill-extrusion-color': '#97a8d1', 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8], 'fill-extrusion-opacity': 0.92 } },
    { id: 'strecke2', type: 'line', source: 'strecken', layout: linie, paint: { 'line-color': '#1b1a2b', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 2.5, 12, 6] } },
    { id: 'strecke1', type: 'line', source: 'strecken', layout: linie, paint: { 'line-color': ['match', ['get', 'art'], 'schwimmen', SPORT_FARBE.schwimmen, 'rad', SPORT_FARBE.rad, 'laufen', SPORT_FARBE.laufen, '#ffffff'], 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.4, 12, 3.6] } },
    { id: 'route2', type: 'line', source: 'route', layout: linie, paint: { 'line-color': '#14554f', 'line-width': 9 } },
    { id: 'route1', type: 'line', source: 'route', layout: linie, paint: { 'line-color': '#3ff0dc', 'line-width': 5.5 } },
    { id: 'orte', type: 'symbol', source: 'o', 'source-layer': 'place', minzoom: 4, filter: ['in', ['get', 'class'], ['literal', ['city', 'town', 'suburb']]], layout: { 'text-field': ['coalesce', ['get', 'name:de'], ['get', 'name']], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, ['match', ['get', 'class'], 'city', 13, 10], 9, ['match', ['get', 'class'], 'city', 24, 'town', 15, 12]] }, paint: { 'text-color': '#ffffff', 'text-halo-color': '#4b4d68', 'text-halo-width': 1.6 } },
    { id: 'laender', type: 'symbol', source: 'o', 'source-layer': 'place', maxzoom: 6, filter: ['==', ['get', 'class'], 'country'], layout: { 'text-field': ['coalesce', ['get', 'name:de'], ['get', 'name']], 'text-font': ['Noto Sans Bold'], 'text-size': 14, 'text-max-width': 7 }, paint: { 'text-color': '#ffffff', 'text-halo-color': '#4b4d68', 'text-halo-width': 1.6 } },
  ],
} as unknown as StyleSpecification

/** Krafteinheiten dieser Woche (alle FitX zusammen), aus den Garmin-Daten */
export type GymStand = { stand: number; ziel: number; zuletzt: string | null }

function infokarte(o: JobOrt, farbe: string, termine: OrtTermine | undefined, gym: GymStand | null): HTMLElement {
  const el = (tag: string, text: string | null, klasse = '') => {
    const e = document.createElement(tag)
    e.className = klasse
    e.textContent = text // nie innerHTML: Namen und Notizen kommen von außen
    return e
  }
  const box = el('div', null, 'g-info')
  box.style.setProperty('--f', farbe)
  const kopf = el('div', null, 'g-info-kopf')
  const a = aussehen(o)
  const ic = el('span', null, 'g-ic')
  ic.style.cssText = `--f:${a.f};--i:${a.i}`
  ic.innerHTML = zeichen(a)
  kopf.append(ic, el('h3', o.name))
  box.append(kopf)
  if (o.typ === 'fitx') {
    box.append(el('p', 'Hier trainierst du.'))
    if (gym) {
      const fertig = gym.stand >= gym.ziel
      box.append(el('p', `Diese Woche: ${gym.stand} von ${gym.ziel} Einheiten${fertig ? ' ✓' : ''}`, 'g-info-zaehler'))
      const balken = el('span', null, 'g-info-balken')
      const fuell = el('i', null)
      fuell.style.width = `${Math.min(100, Math.round((gym.stand / gym.ziel) * 100))}%`
      balken.append(fuell)
      box.append(balken)
      if (gym.zuletzt) box.append(el('p', `Zuletzt trainiert: ${new Date(`${gym.zuletzt}T12:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })}`))
    }
  }
  if (o.typ === 'freund' && o.notizen) box.append(el('p', o.notizen.length > 140 ? `${o.notizen.slice(0, 137)}…` : o.notizen))
  for (const z of termine?.zeilen ?? []) box.append(el('p', z, 'g-info-termin'))
  if (o.adresse) box.append(el('p', o.adresse))
  return box
}

/** So viele Zeilen trägt ein Schild auf der Karte höchstens. */
const ZEILEN = 7

const ruhig = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function JobKarte({ orte, wahlId, neuIds, sport, termine, nurTermine, dreiD, route, randOben = 66, randLinks, randRechts, randUnten, setzen, zentrieren, rahmen = '', onWahl, onSetzen, onLeer, gym = null }: {
  orte: JobOrt[]
  /** Strecken (Heute, Sport) und entdecktes Gebiet (Sport) */
  sport: SportKarte
  wahlId: string | null
  neuIds: Set<string>
  /** Termine je Ort-ID */
  termine: Map<string, OrtTermine>
  /** Orte mit Terminen beschriften, alle anderen abdunkeln */
  nurTermine: boolean
  dreiD: boolean
  route: Route
  /** Höhe der Kopfleiste, die über der Karte liegt */
  randOben?: number
  randLinks: number
  randRechts: number
  randUnten: number
  setzen: boolean
  zentrieren: number
  /** Punkte, die alle ins Bild sollen, als „lng,lat;lng,lat“. Leer = München */
  rahmen?: string
  onWahl: (id: string) => void
  onSetzen: (p: Punkt) => void
  /** Tipp auf die freie Karte */
  onLeer: () => void
  gym?: GymStand | null
}) {
  const box = useRef<HTMLDivElement>(null)
  const karte = useRef<maplibregl.Map | null>(null)
  const [bereit, setBereit] = useState(false)
  const [fehler, setFehler] = useState(false)
  // Die Karte lebt länger als ein Render, Klicks brauchen immer die aktuellen Werte.
  const rand = { left: randLinks, right: randRechts, top: randOben, bottom: randUnten }
  const klick = useRef({ setzen, onWahl, onSetzen, onLeer, rand })
  useEffect(() => { klick.current = { setzen, onWahl, onSetzen, onLeer, rand } })

  useEffect(() => {
    if (!box.current) return
    let m: maplibregl.Map
    try {
      m = new maplibregl.Map({
        container: box.current, style: STIL, center: MITTE, zoom: 9.5, minZoom: 1.6, pitch: 40, maxPitch: 60,
        attributionControl: { compact: true },
      })
    } catch (err) {
      console.error('[karte]', err)
      setFehler(true)
      return
    }
    karte.current = m
    const haeuser = () => {
      const soll = imRaumMuenchen(m.getCenter()) ? 'visible' : 'none'
      if (m.getLayer('haus') && (m.getLayoutProperty('haus', 'visibility') ?? 'visible') !== soll) m.setLayoutProperty('haus', 'visibility', soll)
    }
    m.on('load', () => setBereit(true))
    m.on('moveend', haeuser)
    m.on('error', (e) => console.error('[karte]', e.error))
    m.on('click', (e) => {
      if (klick.current.setzen) klick.current.onSetzen({ lat: e.lngLat.lat, lng: e.lngLat.lng })
      else klick.current.onLeer()
    })
    return () => { karte.current = null; setBereit(false); m.remove() }
  }, [])

  useEffect(() => {
    karte.current?.easeTo({ padding: { left: randLinks, right: randRechts, top: randOben, bottom: randUnten }, duration: ruhig() ? 0 : 300 })
  }, [bereit, randOben, randLinks, randRechts, randUnten])

  useEffect(() => {
    const m = karte.current
    if (!m || !bereit) return
    const entfernen: { remove: () => unknown }[] = []
    // Der gewählte Pin steht mittig. Neben ihn passt die Infokarte nur, wenn genug Karte frei ist.
    const daneben = m.getContainer().clientWidth - randLinks - randRechts > 780
    for (const o of orte) {
      if (o.lat === null || o.lng === null) continue
      const a = aussehen(o)
      const an = o.id === wahlId
      const tt = termine.get(o.id)
      // Zuhause, Freunde, Supermärkte und Praxen, die sich gemeldet haben, bleiben immer farbig.
      const wach = o.typ === 'zuhause' || o.typ === 'freund' || ((o.typ === 'praxis' || o.typ === 'minijob') && (o.status === 'Pending' || o.status === 'Angebot'))
      const blass = nurTermine && termine.size > 0 && !tt && !an && !wach && o.typ !== 'markt' && o.typ !== 'see'
      const b = document.createElement('button')
      b.className = `g-pin${o.typ === 'minijob' ? ' mj' : ''}${o.typ === 'praxis' ? ' rund' : o.typ === 'fitx' || o.typ === 'markt' || o.typ === 'see' ? ' klein' : ''}${an ? ' an' : ''}${tt?.wichtig ? ' gross' : ''}${blass ? ' blass' : ''}`
      b.style.cssText = `--f:${a.f};--i:${a.i};z-index:${an ? 5 : tt?.bald ? 4 : tt ? 3 : blass ? 0 : wach || o.typ === 'praxis' || o.typ === 'minijob' ? 2 : 1}`
      b.innerHTML = zeichen(a)
      b.title = o.name
      if (neuIds.has(o.id)) b.insertAdjacentHTML('beforeend', '<span class="g-marke"></span>')
      if (tt?.bald) b.insertAdjacentHTML('beforeend', `<span class="g-uhr">${svg('uhr')}</span>`)
      const zeile = (text: string) => {
        const t = document.createElement('span')
        t.textContent = text
        return t
      }
      if (an && route) {
        const t = zeile(`${route.minuten} min, ${route.km} km`)
        t.className = 'g-km'
        b.append(t)
      } else if (nurTermine && tt && !an) {
        // Gewählt zeigt die Infokarte alle Zeilen, sonst hängt am Punkt ein Schild.
        const schild = document.createElement('span')
        schild.className = 'g-schild'
        const n = tt.zeilen.length > ZEILEN ? ZEILEN - 1 : ZEILEN
        schild.append(...tt.zeilen.slice(0, n).map(zeile))
        if (tt.zeilen.length > n) schild.append(zeile(`${tt.zeilen.length - n} weitere`))
        b.append(schild)
      }
      b.addEventListener('click', (e) => {
        if (klick.current.setzen) return
        e.stopPropagation()
        klick.current.onWahl(o.id)
      })
      const marker = new maplibregl.Marker({ element: b }).setLngLat([o.lng, o.lat]).addTo(m)
      b.setAttribute('aria-label', [o.name, ...(tt?.bald ? ['bald'] : []), ...(tt?.zeilen ?? [])].join(', '))
      entfernen.push(marker)
      // Praxen haben ihr eigenes Fenster (PraxisInfo).
      if (an && !setzen && o.typ !== 'praxis' && o.typ !== 'minijob') {
        entfernen.push(
          new maplibregl.Popup({ closeButton: false, closeOnClick: false, anchor: daneben ? 'left' : 'bottom', offset: daneben ? [34, 0] : [0, -34], className: 'g-popup', focusAfterOpen: false })
            .setLngLat([o.lng, o.lat])
            .setDOMContent(infokarte(o, a.f === '#1b1a2b' ? a.i : a.f, tt, gym))
            .addTo(m),
        )
      }
    }
    return () => entfernen.forEach((e) => e.remove())
  }, [bereit, orte, wahlId, neuIds, termine, nurTermine, route, setzen, randLinks, randRechts, gym])

  const ziel = orte.find((o) => o.id === wahlId)
  const [zLat, zLng] = [ziel?.lat ?? null, ziel?.lng ?? null]
  useEffect(() => {
    const m = karte.current
    if (!m || !bereit || zLat === null || zLng === null) return
    m.easeTo({ center: [zLng, zLat], zoom: Math.max(m.getZoom(), 10.3), duration: ruhig() ? 0 : 700 })
  }, [bereit, zLat, zLng])

  useEffect(() => {
    karte.current?.easeTo({ pitch: dreiD ? 40 : 0, duration: ruhig() ? 0 : 400 })
  }, [dreiD])

  useEffect(() => {
    const m = karte.current
    if (!m || !bereit) return
    if (!rahmen) {
      if (zentrieren) m.easeTo({ center: MITTE, zoom: 9.5, duration: ruhig() ? 0 : 600 })
      return
    }
    const b = new maplibregl.LngLatBounds()
    for (const p of rahmen.split(';')) {
      const [lng, lat] = p.split(',').map(Number)
      b.extend([lng, lat])
    }
    // Der Rand der Fenster muss stehen, bevor die Karte einpasst. Unten ist Platz für die Schilder.
    m.setPadding(klick.current.rand)
    const schmal = m.getContainer().clientWidth <= 640
    m.fitBounds(b, { padding: { top: 40, bottom: schmal ? 110 : 150, left: schmal ? 105 : 130, right: schmal ? 105 : 130 }, maxZoom: 10.8, duration: ruhig() ? 0 : 600 })
  }, [bereit, zentrieren, rahmen])

  useEffect(() => {
    const m = karte.current
    if (!m || !bereit) return
    const quelle = m.getSource('route') as maplibregl.GeoJSONSource | undefined
    quelle?.setData(route ? { type: 'Feature', properties: {}, geometry: route.linie } : LEER)
    if (!route) return
    const b = new maplibregl.LngLatBounds()
    route.linie.coordinates.forEach((c) => b.extend([c[0], c[1]]))
    m.fitBounds(b, { padding: 50, // kommt zum Rand der Fenster dazu
      duration: ruhig() ? 0 : 700 })
  }, [bereit, route])

  // Daten nur neu setzen, wenn sie sich ändern. Zeitraum und Auswahl laufen über Filter.
  const [linien, gebiet] = [sport?.linien ?? LEER, sport?.gebiet ?? LEER]
  useEffect(() => {
    const m = karte.current
    if (!m || !bereit) return
    ;(m.getSource('strecken') as maplibregl.GeoJSONSource | undefined)?.setData(linien)
    ;(m.getSource('gebiet') as maplibregl.GeoJSONSource | undefined)?.setData(gebiet)
  }, [bereit, linien, gebiet])

  const [ab, strecke] = [sport?.ab ?? '', sport?.wahl ?? null]
  useEffect(() => {
    const m = karte.current
    if (!m || !bereit) return
    const filter: maplibregl.FilterSpecification = strecke === null ? ['>=', ['get', 'tag'], ab] : ['==', ['get', 'id'], strecke]
    for (const id of ['strecke1', 'strecke2']) m.setFilter(id, filter)
    const g = linien.features.find((f) => f.properties?.id === strecke)?.geometry
    if (g?.type !== 'LineString') return
    const b = new maplibregl.LngLatBounds()
    g.coordinates.forEach((c) => b.extend([c[0], c[1]]))
    m.fitBounds(b, { padding: 50, maxZoom: 15, duration: ruhig() ? 0 : 700 })
  }, [bereit, ab, strecke, linien])

  return (
    <div className={`g-karte${setzen ? ' setzen' : ''}`}>
      <div ref={box} style={{ position: 'absolute', inset: 0 }} />
      {!bereit && <p className="g-laden" role="status">{fehler ? 'Die Karte braucht WebGL, dein Browser unterstützt es gerade nicht.' : 'Karte wird geladen…'}</p>}
    </div>
  )
}
