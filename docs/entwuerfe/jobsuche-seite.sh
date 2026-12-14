#!/usr/bin/env bash
# ZWISCHENSTAND, noch nie ausgefuehrt oder getestet. Legt die Dateien der Seite /jobsuche an
# und korrigiert lib/gmail.ts. Vom Projektordner aus starten, danach diese Datei loeschen.
cd "C:/Users/Administrator/Documents/Claude/Personal OS" && mkdir -p components/jobsuche app/jobsuche
py -3.14 - <<'E'
p='lib/gmail.ts';s=open(p,encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
r(" 'zahnarztpraxis', 'zahnärzte', 'praxisteam',"," 'zahnarztpraxis',")
r("const fehlend = alle.filter((id) => !vorhanden.has(id))","// Gmail liefert die neuesten zuerst. Älteste zuerst speichern, damit Antworten die Zuordnung ihres Threads erben.\n    const fehlend = alle.filter((id) => !vorhanden.has(id)).reverse()")
r("      // Älteste zuerst, damit Antworten die Zuordnung ihres Threads erben.\n","")
r("?? proThread.get(m.threadId ?? '') ?? null\n","?? proThread.get(m.threadId ?? '') ?? null\n    if (praxis && m.threadId) proThread.set(m.threadId, praxis)\n")
open(p,'w',encoding='utf-8',newline='\n').write(s)
E
cat > lib/takeout.ts <<'E'
// Liest Google-Takeout-Exporte im Browser (ZIP, GeoJSON/JSON, CSV, KML).
import { unzipSync, strFromU8 } from 'fflate'
import type { JobOrtTyp } from '@/lib/types'

export type Fundort = {
  name: string
  adresse: string | null
  lat: number | null
  lng: number | null
  google_url: string
  notizen: string | null
  typ: JobOrtTyp
  gewaehlt: boolean
}

const PRAXIS = /zahn|dent(?!on)|kiefer|mkg|oralchir|implant|praxis|\bmvz\b|\bdr\.?\s/i

function fundort(name: string, rest: { adresse?: string | null; lat?: number | null; lng?: number | null; url?: string; notiz?: string }): Fundort | null {
  const n = name.trim()
  if (!n) return null
  let lat = rest.lat ?? null
  let lng = rest.lng ?? null
  const url = rest.url ?? ''
  if (lat === null || lng === null) {
    const m = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? url.match(/[@/](-?\d+\.\d+),\+?(-?\d+\.\d+)/)
    if (m) [lat, lng] = [Number(m[1]), Number(m[2])]
  }
  if (lat === 0 && lng === 0) lat = lng = null // Takeout schreibt 0,0 bei fehlendem Standort

  // Dieselbe Praxis steht je nach Datei mit anderer URL drin, die Orts-ID ist aber gleich.
  const hex = url.match(/0x[0-9a-f]+:(0x[0-9a-f]+)/i)?.[1]
  const cid = url.match(/[?&]cid=(\d+)/)?.[1] ?? (hex ? BigInt(hex).toString() : null)
  const zuhause = /^(zuhause|zu hause|home)$/i.test(n)
  const typ: JobOrtTyp = zuhause ? 'zuhause' : /fit\s?x\b/i.test(n) ? 'fitx' : 'praxis'
  return {
    name: n, adresse: rest.adresse?.trim() || null, lat, lng,
    google_url: cid ? `https://maps.google.com/?cid=${cid}` : /^https?:/.test(url) ? url : `import:${n}|${lat}|${lng}`,
    notizen: rest.notiz?.trim() || null,
    typ,
    gewaehlt: typ !== 'praxis' || PRAXIS.test(n),
  }
}

type Roh = Record<string, unknown>
const obj = (v: unknown): Roh => (v && typeof v === 'object' ? (v as Roh) : {})
const str = (...w: unknown[]) => String(w.find((x) => typeof x === 'string' && x.trim()) ?? '')

function ausJson(text: string): (Fundort | null)[] {
  const features = obj(JSON.parse(text)).features
  if (!Array.isArray(features)) return []
  return features.map((f) => {
    const p = obj(obj(f).properties)
    const ort = obj(p.location ?? p.Location)
    const koord = obj(obj(f).geometry).coordinates
    const [lng, lat] = Array.isArray(koord) ? koord.map(Number) : [null, null]
    return fundort(str(ort.name, ort['Business Name'], p.Title, p.name), {
      adresse: str(ort.address, ort.Address, p.address), lat, lng,
      url: str(p.google_maps_url, p['Google Maps URL']), notiz: str(p.Comment, p.comment),
    })
  })
}

function csvZeilen(text: string): string[][] {
  const zeilen: string[][] = [[]]
  let feld = ''
  let zitat = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (zitat) {
      if (c === '"' && text[i + 1] === '"') { feld += '"'; i++ } else if (c === '"') zitat = false
      else feld += c
    } else if (c === '"') zitat = true
    else if (c === ',') { zeilen[zeilen.length - 1].push(feld); feld = '' }
    else if (c === '\n') { zeilen[zeilen.length - 1].push(feld); feld = ''; zeilen.push([]) }
    else if (c !== '\r') feld += c
  }
  zeilen[zeilen.length - 1].push(feld)
  return zeilen
}

function ausCsv(text: string): (Fundort | null)[] {
  const zeilen = csvZeilen(text.replace(/^\uFEFF/, ''))
  const start = zeilen.findIndex((z) => z.some((f) => /^(titel|title)$/i.test(f.trim())))
  if (start < 0) return []
  const spalte = (re: RegExp) => zeilen[start].findIndex((f) => re.test(f.trim()))
  const [titel, notiz, url] = [spalte(/^(titel|title)$/i), spalte(/^(notiz|note)$/i), spalte(/^url$/i)]
  return zeilen.slice(start + 1).map((z) => fundort(z[titel] ?? '', { url: z[url] ?? '', notiz: z[notiz] ?? '' }))
}

function ausKml(text: string): (Fundort | null)[] {
  const doc = new DOMParser().parseFromString(text, 'text/xml')
  return [...doc.getElementsByTagName('Placemark')].map((p) => {
    const wert = (tag: string) => p.getElementsByTagName(tag)[0]?.textContent?.trim() ?? ''
    const [lng, lat] = wert('coordinates').split(',').map(Number)
    const ok = Number.isFinite(lat) && Number.isFinite(lng)
    return fundort(wert('name'), { adresse: wert('address'), lat: ok ? lat : null, lng: ok ? lng : null })
  })
}

function ausDatei(name: string, text: string): (Fundort | null)[] {
  if (/rezension|review/i.test(name)) return []
  if (/\.(geo)?json$/i.test(name)) return ausJson(text)
  if (/\.csv$/i.test(name)) return ausCsv(text)
  if (/\.kml$/i.test(name)) return ausKml(text)
  return []
}

export async function leseExport(dateien: File[]): Promise<Fundort[]> {
  const funde: (Fundort | null)[] = []
  for (const datei of dateien) {
    if (/\.(zip|kmz)$/i.test(datei.name)) {
      const inhalt = unzipSync(new Uint8Array(await datei.arrayBuffer()), {
        filter: (f) => /\.(json|geojson|csv|kml)$/i.test(f.name),
      })
      for (const [name, bytes] of Object.entries(inhalt)) {
        // Im ZIP liegen auch fremde JSON-Dateien. Eine kaputte darf den Import nicht stoppen.
        try { funde.push(...ausDatei(name, strFromU8(bytes))) } catch (err) { console.error('[takeout]', name, err) }
      }
    } else funde.push(...ausDatei(datei.name, await datei.text()))
  }
  const eindeutig = new Map<string, Fundort>()
  for (const f of funde) {
    if (!f) continue
    const alt = eindeutig.get(f.google_url)
    // Die Fassung mit Standort gewinnt.
    if (!alt || (alt.lat === null && f.lat !== null)) eindeutig.set(f.google_url, f)
  }
  return [...eindeutig.values()].sort((a, b) => Number(b.gewaehlt) - Number(a.gewaehlt) || a.name.localeCompare(b.name, 'de'))
}
E
py -3.14 - <<'E'
# Icons 1:1 aus dem freigegebenen Entwurf uebernehmen
import re
s=open('docs/entwuerfe/gta-style.html',encoding='utf-8').read()
ic=dict(re.findall(r"(\w+):svg\('(.*?)'\)",s))
ic['brief']='<path d="M1.5 4.500h21L12 13zM1.500 7.500 12 16l10.500-8.500v12h-21z"/>'
ic['plus']='<path d="M9.500 2h5v7.500H22v5h-7.500V22h-5v-7.500H2v-5h7.500z"/>'
keys=['haus','hantel','zahn','dollar','pfeil','buch','sack','kreuz','brief','plus']
out="""import type { JobOrt } from '@/lib/types'

// Eigene Zeichnungen im Stil der GTA-6-Kartensymbole. Nur feste Strings, nie Nutzerdaten.
export const ICON = {
"""+''.join(f"  {k}: '{ic[k]}',\n" for k in keys)+"""} as const
export type IconName = keyof typeof ICON

export const svg = (name: IconName) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`

export type Aussehen = { f: string; i: string; icon: IconName }
const TINTE = '#1b1a2b'

const STATUS_LOOK: Record<JobOrt['status'], Aussehen> = {
  Offen: { f: '#ffffff', i: TINTE, icon: 'zahn' },
  Beworben: { f: TINTE, i: '#f27ba5', icon: 'zahn' },
  Pending: { f: '#8be3a0', i: TINTE, icon: 'dollar' },
  Angebot: { f: '#8be3a0', i: TINTE, icon: 'dollar' },
  Absage: { f: '#8f8ca6', i: TINTE, icon: 'kreuz' },
}
export const BRIEF: Aussehen = { f: '#f3c14b', i: TINTE, icon: 'brief' }

export function aussehen(o: Pick<JobOrt, 'typ' | 'status'>): Aussehen {
  if (o.typ === 'zuhause') return { f: '#3fe0c5', i: TINTE, icon: 'haus' }
  if (o.typ === 'fitx') return { f: '#b7c0fb', i: TINTE, icon: 'hantel' }
  return STATUS_LOOK[o.status]
}

export function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICON[name] }} />
}

export function Kachel({ a }: { a: Aussehen }) {
  return (
    <span className="g-ic" style={{ '--f': a.f, '--i': a.i } as React.CSSProperties}>
      <Icon name={a.icon} />
    </span>
  )
}
"""
open('components/jobsuche/icons.tsx','w',encoding='utf-8',newline='\n').write(out)
E
cat > components/jobsuche/JobKarte.tsx <<'E'
'use client'

import { useEffect, useRef, useState } from 'react'
import maplibregl, { type StyleSpecification } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { JobOrt } from '@/lib/types'
import { aussehen, svg } from './icons'

export type Punkt = { lat: number; lng: number }
export type Route = { linie: GeoJSON.LineString; minuten: number; km: number } | null

const MITTE: [number, number] = [11.575, 48.137]
const GRENZE: [number, number][] = [
  [11.02, 48.28], [11.1, 48.46], [11.36, 48.43], [11.5, 48.53], [11.86, 48.5], [12.0, 48.4], [12.18, 48.36], [12.12, 48.12],
  [12.2, 47.99], [11.98, 47.9], [11.74, 47.95], [11.6, 47.86], [11.32, 47.8], [11.14, 47.9], [11.16, 48.05], [11.02, 48.28],
]
const LEER: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }

const strasse = (id: string, klassen: string[], farbe: string, w: number, minzoom = 0) => ({
  id, type: 'line', source: 'o', 'source-layer': 'transportation', minzoom,
  filter: ['in', ['get', 'class'], ['literal', klassen]],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': farbe, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 8, w, 12, w * 3.2, 16, w * 14] },
})
const flaeche = (id: string, layer: string, klassen: string[], farbe: string) => ({
  id, type: 'fill', source: 'o', 'source-layer': layer,
  filter: ['in', ['get', 'class'], ['literal', klassen]], paint: { 'fill-color': farbe },
})
const linie = { 'line-cap': 'round', 'line-join': 'round' }

const STIL = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    o: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
    nebel: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-60, -20], [80, -20], [80, 75], [-60, 75], [-60, -20]], GRENZE] } } },
    rand: { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: GRENZE } } },
    route: { type: 'geojson', data: LEER },
  },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#9cc79a' } },
    flaeche('wald', 'landcover', ['wood'], '#74b08e'),
    flaeche('park', 'landcover', ['grass'], '#92c396'),
    flaeche('stadt', 'landuse', ['residential', 'commercial', 'industrial', 'retail', 'suburb', 'neighbourhood'], '#ccd0dc'),
    { id: 'wasser', type: 'fill', source: 'o', 'source-layer': 'water', paint: { 'fill-color': '#3fa8cc' } },
    { id: 'ufer', type: 'line', source: 'o', 'source-layer': 'water', paint: { 'line-color': '#7fd0e4', 'line-width': 3 } },
    { id: 'fluss', type: 'line', source: 'o', 'source-layer': 'waterway', filter: ['==', ['get', 'class'], 'river'], paint: { 'line-color': '#3fa8cc', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 14, 9] } },
    strasse('s1', ['minor', 'service'], '#eceef4', 0.2, 11),
    strasse('s2', ['tertiary', 'secondary'], '#f4f5f9', 0.4, 9),
    strasse('s3', ['primary', 'trunk'], '#ffffff', 0.75),
    strasse('a1', ['motorway'], '#a9a8b8', 2.1),
    strasse('a2', ['motorway'], '#fbf3cf', 1.35),
    { id: 'haus', type: 'fill-extrusion', source: 'o', 'source-layer': 'building', minzoom: 12.5, paint: { 'fill-extrusion-color': '#97a8d1', 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8], 'fill-extrusion-opacity': 0.92 } },
    { id: 'route2', type: 'line', source: 'route', layout: linie, paint: { 'line-color': '#14554f', 'line-width': 9 } },
    { id: 'route1', type: 'line', source: 'route', layout: linie, paint: { 'line-color': '#3ff0dc', 'line-width': 5.5 } },
    { id: 'nebel', type: 'fill', source: 'nebel', paint: { 'fill-color': '#24264a', 'fill-opacity': 0.96 } },
    { id: 'nrand', type: 'line', source: 'rand', paint: { 'line-color': '#dfe3f5', 'line-width': 3, 'line-opacity': 0.8 } },
    { id: 'orte', type: 'symbol', source: 'o', 'source-layer': 'place', filter: ['in', ['get', 'class'], ['literal', ['city', 'town', 'suburb']]], layout: { 'text-field': ['coalesce', ['get', 'name:de'], ['get', 'name']], 'text-font': ['Noto Sans Bold'], 'text-size': ['match', ['get', 'class'], 'city', 24, 'town', 15, 12] }, paint: { 'text-color': '#ffffff', 'text-halo-color': '#4b4d68', 'text-halo-width': 1.6 } },
  ],
} as unknown as StyleSpecification

function infokarte(o: JobOrt, farbe: string): HTMLElement {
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
  ic.innerHTML = svg(a.icon)
  kopf.append(ic, el('h3', o.name))
  box.append(kopf)
  if (o.adresse) box.append(el('p', o.adresse))
  if (o.leistungen) box.append(el('p', o.leistungen.length > 140 ? `${o.leistungen.slice(0, 140)}…` : o.leistungen))
  if (o.typ === 'praxis') {
    const fuss = el('div', null, 'g-info-fuss')
    fuss.append(el('span', o.fahrtweg), el('b', o.status))
    box.append(fuss)
  }
  return box
}

const ruhig = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function JobKarte({ orte, wahlId, neuIds, dreiD, route, randLinks, randRechts, setzen, zentrieren, onWahl, onSetzen }: {
  orte: JobOrt[]
  wahlId: string | null
  neuIds: Set<string>
  dreiD: boolean
  route: Route
  randLinks: number
  randRechts: number
  setzen: boolean
  zentrieren: number
  onWahl: (id: string) => void
  onSetzen: (p: Punkt) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const karte = useRef<maplibregl.Map | null>(null)
  const [bereit, setBereit] = useState(false)
  const [fehler, setFehler] = useState(false)
  // Die Karte lebt länger als ein Render, Klicks brauchen immer die aktuellen Werte.
  const klick = useRef({ setzen, onWahl, onSetzen })
  useEffect(() => { klick.current = { setzen, onWahl, onSetzen } })

  useEffect(() => {
    if (!box.current) return
    let m: maplibregl.Map
    try {
      m = new maplibregl.Map({
        container: box.current, style: STIL, center: MITTE, zoom: 9.5, pitch: 40, maxPitch: 60,
        attributionControl: { compact: true },
      })
    } catch (err) {
      console.error('[karte]', err)
      setFehler(true)
      return
    }
    karte.current = m
    m.on('load', () => setBereit(true))
    m.on('error', (e) => console.error('[karte]', e.error))
    m.on('click', (e) => {
      if (klick.current.setzen) klick.current.onSetzen({ lat: e.lngLat.lat, lng: e.lngLat.lng })
    })
    return () => { karte.current = null; setBereit(false); m.remove() }
  }, [])

  useEffect(() => {
    karte.current?.easeTo({ padding: { left: randLinks, right: randRechts, top: 66, bottom: 0 }, duration: ruhig() ? 0 : 300 })
  }, [bereit, randLinks, randRechts])

  useEffect(() => {
    const m = karte.current
    if (!m || !bereit) return
    const entfernen: { remove: () => unknown }[] = []
    for (const o of orte) {
      if (o.lat === null || o.lng === null) continue
      const a = aussehen(o)
      const an = o.id === wahlId
      const b = document.createElement('button')
      b.className = `g-pin${o.typ === 'praxis' ? ' rund' : o.typ === 'fitx' ? ' klein' : ''}${an ? ' an' : ''}`
      b.style.cssText = `--f:${a.f};--i:${a.i};z-index:${an ? 3 : o.typ === 'praxis' ? 2 : 1}`
      b.innerHTML = svg(a.icon)
      b.title = o.name
      if (neuIds.has(o.id)) b.insertAdjacentHTML('beforeend', '<span class="g-marke"></span>')
      if (an && route) {
        const t = document.createElement('span')
        t.className = 'g-km'
        t.textContent = `${route.minuten} min, ${route.km} km`
        b.append(t)
      }
      b.addEventListener('click', (e) => {
        if (klick.current.setzen) return
        e.stopPropagation()
        klick.current.onWahl(o.id)
      })
      const marker = new maplibregl.Marker({ element: b }).setLngLat([o.lng, o.lat]).addTo(m)
      b.setAttribute('aria-label', o.name)
      entfernen.push(marker)
      if (an && !setzen) {
        entfernen.push(
          new maplibregl.Popup({ closeButton: false, closeOnClick: false, anchor: 'left', offset: [34, 0], className: 'g-popup', focusAfterOpen: false })
            .setLngLat([o.lng, o.lat])
            .setDOMContent(infokarte(o, a.f === '#1b1a2b' ? a.i : a.f))
            .addTo(m),
        )
      }
    }
    return () => entfernen.forEach((e) => e.remove())
  }, [bereit, orte, wahlId, neuIds, route, setzen])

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
    if (zentrieren) karte.current?.easeTo({ center: MITTE, zoom: 9.5, duration: ruhig() ? 0 : 600 })
  }, [zentrieren])

  useEffect(() => {
    const m = karte.current
    if (!m || !bereit) return
    const quelle = m.getSource('route') as maplibregl.GeoJSONSource | undefined
    quelle?.setData(route ? { type: 'Feature', properties: {}, geometry: route.linie } : LEER)
    if (!route) return
    const b = new maplibregl.LngLatBounds()
    route.linie.coordinates.forEach((c) => b.extend([c[0], c[1]]))
    m.fitBounds(b, { padding: window.innerWidth > 1000 ? { left: 70, right: 380, top: 90, bottom: 90 } : 40, duration: ruhig() ? 0 : 700 })
  }, [bereit, route])

  return (
    <div className={`g-karte${setzen ? ' setzen' : ''}`}>
      <div ref={box} style={{ position: 'absolute', inset: 0 }} />
      {!bereit && <p className="g-laden" role="status">{fehler ? 'Die Karte braucht WebGL, dein Browser unterstützt es gerade nicht.' : 'Karte wird geladen…'}</p>}
    </div>
  )
}
E
cat > components/jobsuche/OrtFenster.tsx <<'E'
'use client'

import { useState } from 'react'
import type { JobOrt, JobOrtTyp, JobStatus } from '@/lib/types'
import { STATUS, api } from './daten'

export type Entwurf = Partial<JobOrt> & { typ: JobOrtTyp }

const lokal = (iso: string | null | undefined) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function OrtFenster({ start, versteckt, onAendern, onSetzen, onFertig, onGeloescht, onZu }: {
  start: Entwurf
  versteckt: boolean
  onAendern: (e: Entwurf) => void
  onSetzen: () => void
  onFertig: (o: JobOrt) => void
  onGeloescht: (id: string) => void
  onZu: () => void
}) {
  const e = start
  const [laedt, setLaedt] = useState<'' | 'suche' | 'speichern' | 'loeschen'>('')
  const [fehler, setFehler] = useState('')
  const [sicher, setSicher] = useState(false)
  const praxis = e.typ === 'praxis'
  const hatPunkt = typeof e.lat === 'number'

  const feld = (key: 'name' | 'adresse' | 'website' | 'email' | 'telefon' | 'ansprechpartner' | 'fahrtweg', label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="g-feld">
      {label}
      <input value={e[key] ?? ''} onChange={(ev) => onAendern({ ...e, [key]: ev.target.value })} {...extra} />
    </label>
  )

  async function suche() {
    setLaedt('suche')
    setFehler('')
    const r = await api<{ treffer: { lat: number; lng: number } | null }>(`/api/jobs/geocode?q=${encodeURIComponent(e.adresse ?? '')}`)
    setLaedt('')
    if (!r.ok) return setFehler(r.fehler)
    if (!r.daten.treffer) return setFehler('Adresse nicht gefunden. Setz den Punkt einfach selbst auf der Karte.')
    onAendern({ ...e, lat: r.daten.treffer.lat, lng: r.daten.treffer.lng })
  }

  async function speichern(ev: React.FormEvent) {
    ev.preventDefault()
    setLaedt('speichern')
    setFehler('')
    const { id, ...felder } = e
    if (id) {
      const r = await api<JobOrt>(`/api/jobs/${id}`, 'PATCH', felder)
      setLaedt('')
      return r.ok ? onFertig(r.daten) : setFehler(r.fehler)
    }
    const r = await api<{ orte: JobOrt[] }>('/api/jobs', 'POST', { orte: [felder] })
    setLaedt('')
    if (!r.ok) return setFehler(r.fehler)
    onFertig(r.daten.orte[0])
  }

  async function loeschen() {
    if (!e.id) return
    if (!sicher) return setSicher(true)
    setLaedt('loeschen')
    const r = await api(`/api/jobs/${e.id}`, 'DELETE')
    setLaedt('')
    if (!r.ok) return setFehler(r.fehler)
    onGeloescht(e.id)
  }

  return (
    <form className="g-fenster" onSubmit={speichern} style={versteckt ? { display: 'none' } : undefined} aria-label="Ort bearbeiten">
      <header>
        <h2>{e.id ? e.name || 'Bearbeiten' : praxis ? 'Neue Praxis' : e.typ === 'zuhause' ? 'Zuhause' : 'Neues FitX'}</h2>
        <button type="button" className="g-zu" onClick={onZu} aria-label="Fenster schließen">×</button>
      </header>
      <div className="g-fenster-inhalt">
        {feld('name', 'Name', { required: true, autoFocus: true })}
        {feld('adresse', 'Adresse', { placeholder: 'Straße, PLZ, Ort' })}
        <div className="g-reihe">
          <button type="button" className="g-knopf" onClick={suche} disabled={!e.adresse?.trim() || laedt !== ''}>
            {laedt === 'suche' ? 'Suche läuft…' : 'Adresse suchen'}
          </button>
          <button type="button" className="g-knopf" onClick={onSetzen}>Auf Karte setzen</button>
          <span className={hatPunkt ? 'g-gut' : 'g-matt'}>{hatPunkt ? 'Punkt gesetzt' : 'Noch kein Punkt'}</span>
        </div>
        <p className="g-matt klein">„Adresse suchen“ schickt die Adresse an OpenStreetMap. „Auf Karte setzen“ bleibt bei dir.</p>

        {praxis && (
          <>
            <fieldset className="g-status">
              <legend>Status</legend>
              {STATUS.map((s: JobStatus) => (
                <button key={s} type="button" aria-pressed={(e.status ?? 'Offen') === s} onClick={() => onAendern({ ...e, status: s })}>{s}</button>
              ))}
            </fieldset>
            <div className="g-zwei">
              {feld('email', 'E-Mail', { type: 'email', placeholder: 'praxis@beispiel.de' })}
              {feld('telefon', 'Telefon', { type: 'tel' })}
              {feld('ansprechpartner', 'Ansprechpartner')}
              {feld('website', 'Website')}
              {feld('fahrtweg', 'Fahrtweg', { placeholder: 'z. B. 35 min mit der S-Bahn' })}
              <label className="g-feld">
                Interview
                <input type="datetime-local" value={lokal(e.interview_am)} onChange={(ev) => onAendern({ ...e, interview_am: ev.target.value ? new Date(ev.target.value).toISOString() : null })} />
              </label>
            </div>
            <label className="g-feld">
              Leistungen
              <textarea rows={3} value={e.leistungen ?? ''} onChange={(ev) => onAendern({ ...e, leistungen: ev.target.value })} placeholder="Implantologie, Kinderzahnheilkunde, Prothetik" />
            </label>
            <label className="g-feld">
              Notizen
              <textarea rows={3} value={e.notizen ?? ''} onChange={(ev) => onAendern({ ...e, notizen: ev.target.value })} />
            </label>
          </>
        )}
        {fehler && <p className="g-fehler" role="alert">{fehler}</p>}
      </div>
      <footer>
        {e.id && (
          <button type="button" className="g-knopf rot" onClick={loeschen} disabled={laedt !== ''}>
            {laedt === 'loeschen' ? 'Löscht…' : sicher ? 'Wirklich löschen' : 'Löschen'}
          </button>
        )}
        <button className="g-knopf pink" disabled={laedt !== ''}>{laedt === 'speichern' ? 'Speichert…' : 'Speichern'}</button>
      </footer>
    </form>
  )
}
E
cat > components/jobsuche/daten.ts <<'E'
import type { JobStatus } from '@/lib/types'

export const STATUS: JobStatus[] = ['Offen', 'Beworben', 'Pending', 'Angebot', 'Absage']

type Antwort<T> = { ok: true; daten: T } | { ok: false; fehler: string }

export async function api<T = unknown>(url: string, method = 'GET', body?: unknown): Promise<Antwort<T>> {
  try {
    const r = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
    const daten = await r.json().catch(() => null)
    if (!r.ok || !daten) return { ok: false, fehler: daten?.error ?? `Serverfehler (${r.status})` }
    return { ok: true, daten: daten as T }
  } catch (err) {
    console.error('[jobsuche]', url, err)
    return { ok: false, fehler: 'Keine Verbindung zum Server' }
  }
}
E
cat > components/jobsuche/ImportFenster.tsx <<'E'
'use client'

import { useState } from 'react'
import { leseExport, type Fundort } from '@/lib/takeout'
import type { JobOrt, JobOrtTyp } from '@/lib/types'
import { api } from './daten'

const warte = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function ImportFenster({ vorhanden, onFertig, onZu }: {
  vorhanden: JobOrt[]
  onFertig: (meldung: string) => void
  onZu: () => void
}) {
  const [funde, setFunde] = useState<Fundort[] | null>(null)
  const [schritt, setSchritt] = useState('')
  const [fehler, setFehler] = useState('')
  const hatZuhause = vorhanden.some((o) => o.typ === 'zuhause')
  const bekannt = new Set(vorhanden.map((o) => o.google_url))
  const auswahl = funde?.filter((f) => f.gewaehlt) ?? []

  async function lesen(dateien: File[]) {
    if (!dateien.length) return
    setFehler('')
    setSchritt('Datei wird gelesen…')
    try {
      const alle = await leseExport(dateien)
      const neu = alle
        .filter((f) => !bekannt.has(f.google_url))
        .map((f) => (f.typ === 'zuhause' && hatZuhause ? { ...f, gewaehlt: false } : f))
      setFunde(neu)
      if (!alle.length) setFehler('In der Datei habe ich keine Orte gefunden.')
      else if (!neu.length) setFehler('Alle Orte aus dieser Datei sind schon importiert.')
    } catch (err) {
      console.error('[import]', err)
      setFehler('Die Datei ließ sich nicht lesen.')
    }
    setSchritt('')
  }

  const aendern = (url: string, neu: Partial<Fundort>) =>
    setFunde((alt) => alt?.map((f) => (f.google_url === url ? { ...f, ...neu } : f)) ?? null)

  async function importieren() {
    setFehler('')
    if (auswahl.filter((f) => f.typ === 'zuhause').length + Number(hatZuhause) > 1) {
      return setFehler('Es kann nur ein Zuhause geben.')
    }
    const fertig: Omit<Fundort, 'gewaehlt'>[] = []
    let ohne = 0
    for (const [i, { gewaehlt: _, ...f }] of auswahl.entries()) {
      // Adresse von Zuhause nie ungefragt nach außen schicken.
      if (f.lat === null && f.typ !== 'zuhause') {
        setSchritt(`Standort suchen: ${i + 1} von ${auswahl.length}`)
        const r = await api<{ treffer: { lat: number; lng: number; adresse: string } | null }>(`/api/jobs/geocode?q=${encodeURIComponent(f.adresse ?? f.name)}`)
        if (r.ok && r.daten.treffer) {
          f.lat = r.daten.treffer.lat
          f.lng = r.daten.treffer.lng
          f.adresse ??= r.daten.treffer.adresse
        }
        await warte(1100) // OpenStreetMap erlaubt eine Anfrage pro Sekunde
      }
      if (f.lat === null) ohne++
      fertig.push(f)
    }
    setSchritt('Wird gespeichert…')
    const r = await api<{ orte: JobOrt[] }>('/api/jobs', 'POST', { orte: fertig })
    setSchritt('')
    if (!r.ok) return setFehler(r.fehler)
    onFertig(`${r.daten.orte.length} Orte importiert${ohne ? `, ${ohne} ohne Standort` : ''}`)
  }

  return (
    <section className="g-fenster breit" aria-label="Import aus Google Maps">
      <header>
        <h2>Aus Google Maps importieren</h2>
        <button type="button" className="g-zu" onClick={onZu} aria-label="Fenster schließen">×</button>
      </header>
      <div className="g-fenster-inhalt">
        {!funde?.length ? (
          <>
            <ol className="g-schritte">
              <li><a href="https://takeout.google.com/" target="_blank" rel="noreferrer">Google Takeout</a> mit dem Konto öffnen, in dem du die Praxen markiert hast.</li>
              <li>Auf „Auswahl aufheben“ klicken, dann nur „Gespeichert“ und „Maps (Meine Orte)“ anhaken.</li>
              <li>Export erstellen. Google schickt dir eine Mail mit dem Download.</li>
              <li>Die ZIP-Datei hier auswählen.</li>
            </ol>
            <label className="g-datei">
              Datei auswählen
              <input type="file" multiple accept=".zip,.json,.geojson,.csv,.kml,.kmz" onChange={(e) => lesen([...(e.target.files ?? [])])} />
            </label>
          </>
        ) : (
          <>
            <p>{funde.length} neue Orte gefunden. Was nach Zahnarzt klingt, ist schon angehakt.</p>
            <ul className="g-funde">
              {funde.map((f) => (
                <li key={f.google_url}>
                  <label>
                    <input type="checkbox" checked={f.gewaehlt} onChange={(e) => aendern(f.google_url, { gewaehlt: e.target.checked })} />
                    <span><b>{f.name}</b><small>{f.adresse ?? (f.lat === null ? 'Standort wird gesucht' : 'Standort vorhanden')}</small></span>
                  </label>
                  <select aria-label={`Art von ${f.name}`} value={f.typ} onChange={(e) => aendern(f.google_url, { typ: e.target.value as JobOrtTyp })}>
                    <option value="praxis">Praxis</option>
                    <option value="fitx">FitX</option>
                    <option value="zuhause">Zuhause</option>
                  </select>
                </li>
              ))}
            </ul>
          </>
        )}
        {schritt && <p role="status">{schritt}</p>}
        {fehler && <p className="g-fehler" role="alert">{fehler}</p>}
      </div>
      {!!funde?.length && (
        <footer>
          <button type="button" className="g-knopf pink" disabled={!auswahl.length || !!schritt} onClick={importieren}>{auswahl.length} importieren</button>
        </footer>
      )}
    </section>
  )
}
E
cat > components/jobsuche/MailHandy.tsx <<'E'
'use client'

import { useEffect, useRef, useState } from 'react'
import type { GmailStatus, JobMail, JobOrt, JobStatus } from '@/lib/types'
import { aussehen, BRIEF, Kachel } from './icons'
import { STATUS, api } from './daten'

const zeit = (iso: string) => new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

function alsBase64(datei: File): Promise<string> {
  return new Promise((ok, fehler) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).split(',')[1] ?? '')
    r.onerror = () => fehler(r.error)
    r.readAsDataURL(datei)
  })
}

export function MailHandy({ praxis, mails, praxen, gmail, onStatus, onBearbeiten, onAnlegen, onNeuLaden, onZu }: {
  praxis: JobOrt | null
  mails: JobMail[]
  praxen: JobOrt[]
  gmail: GmailStatus
  onStatus: (s: JobStatus) => void
  onBearbeiten: () => void
  onAnlegen: (m: JobMail) => void
  onNeuLaden: () => Promise<void>
  onZu: () => void
}) {
  const eingang = mails.filter((m) => m.richtung === 'ein').at(-1)
  const letzte = mails.at(-1)
  const an = praxis?.email ?? eingang?.von_email ?? ''
  const [betreff, setBetreff] = useState(
    letzte?.betreff ? `Re: ${letzte.betreff.replace(/^(re|aw):\s*/i, '')}` : 'Bewerbung als Assistenzzahnarzt',
  )
  const [text, setText] = useState('')
  const [dateien, setDateien] = useState<File[]>([])
  const [laedt, setLaedt] = useState(false)
  const [fehler, setFehler] = useState('')
  const ende = useRef<HTMLDivElement>(null)
  useEffect(() => { ende.current?.scrollIntoView({ block: 'end' }) }, [mails.length])

  async function senden(e: React.FormEvent) {
    e.preventDefault()
    setFehler('')
    if (dateien.reduce((s, d) => s + d.size, 0) > 2_900_000) return setFehler('Anhänge sind zusammen größer als 2,9 MB')
    setLaedt(true)
    const anhaenge = await Promise.all(dateien.map(async (d) => ({ name: d.name, typ: d.type, base64: await alsBase64(d) })))
    const r = await api('/api/jobs/mail', 'POST', { an, betreff, text, anhaenge, praxis_id: praxis?.id ?? null, antwort_auf: letzte?.id ?? null })
    if (!r.ok) { setLaedt(false); return setFehler(r.fehler) }
    setText('')
    setDateien([])
    await onNeuLaden()
    setLaedt(false)
  }

  async function mailAendern(body: unknown) {
    if (!letzte) return
    const r = await api(`/api/jobs/mail/${encodeURIComponent(letzte.id)}`, 'PATCH', body)
    if (!r.ok) return setFehler(r.fehler)
    onZu()
    await onNeuLaden()
  }

  return (
    <aside className="g-handy" aria-label="Nachrichten">
      <div className="g-handy-kopf">
        <Kachel a={praxis ? aussehen(praxis) : BRIEF} />
        <div>
          <h3>{praxis?.name ?? eingang?.von_name ?? eingang?.von_email ?? 'Unbekannt'}</h3>
          <small>{an || 'Keine E-Mail-Adresse'}</small>
        </div>
        <button type="button" className="g-zu" onClick={onZu} aria-label="Handy weglegen">×</button>
      </div>

      {praxis ? (
        <div className="g-handy-status">
          {STATUS.map((s) => <button key={s} type="button" aria-pressed={s === praxis.status} onClick={() => onStatus(s)}>{s}</button>)}
          <button type="button" className="bearbeiten" onClick={onBearbeiten}>Infos bearbeiten</button>
        </div>
      ) : letzte && (
        <div className="g-handy-status">
          <button type="button" onClick={() => onAnlegen(eingang ?? letzte)}>Als Praxis anlegen</button>
          <button type="button" onClick={() => mailAendern({ ignoriert: true })}>Ausblenden</button>
          {praxen.length > 0 && (
            <select aria-label="Praxis zuordnen" value="" onChange={(e) => mailAendern({ praxis_id: e.target.value })}>
              <option value="">Praxis zuordnen</option>
              {praxen.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
        </div>
      )}

      <div className="g-chat">
        {!mails.length && <p className="g-leer">Noch kein Kontakt mit dieser Praxis.</p>}
        {mails.map((m) => (
          <div key={m.id} className={`g-msg ${m.richtung}`}>
            {m.betreff && <b>{m.betreff}</b>}
            <span>{m.text}</span>
            <small>{zeit(m.gesendet_am)}</small>
          </div>
        ))}
        <div ref={ende} />
      </div>

      {!gmail ? (
        <div className="g-tippen">
          <p>Gmail ist noch nicht verbunden. Starte im Projektordner:</p>
          <code>node scripts/gmail-login.mjs</code>
        </div>
      ) : !an ? (
        <div className="g-tippen">
          <p>Zum Schreiben fehlt die E-Mail-Adresse.</p>
          <button type="button" className="g-senden" onClick={onBearbeiten}>E-Mail eintragen</button>
        </div>
      ) : (
        <form className="g-tippen" onSubmit={senden}>
          <input aria-label="Betreff" value={betreff} onChange={(e) => setBetreff(e.target.value)} required />
          <textarea aria-label="Nachricht" placeholder="E-Mail schreiben" value={text} onChange={(e) => setText(e.target.value)} required />
          <label className="g-anhang">
            {dateien.length ? dateien.map((d) => d.name).join(', ') : 'Lebenslauf anhängen'}
            <input type="file" multiple onChange={(e) => setDateien([...(e.target.files ?? [])])} />
          </label>
          {fehler && <p className="g-fehler" role="alert">{fehler}</p>}
          <button className="g-senden" disabled={laedt}>{laedt ? 'Wird gesendet…' : letzte ? 'Antwort senden' : 'Bewerbung senden'}</button>
        </form>
      )}
    </aside>
  )
}
E
cat > components/jobsuche/Jobsuche.tsx <<'E'
'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { JobDaten, JobMail, JobOrt, JobStatus } from '@/lib/types'
import { JobKarte, type Route } from './JobKarte'
import { OrtFenster, type Entwurf } from './OrtFenster'
import { ImportFenster } from './ImportFenster'
import { MailHandy } from './MailHandy'
import { aussehen, BRIEF, Icon, Kachel, type IconName } from './icons'
import { STATUS, api } from './daten'
import './jobsuche.css'

const TABS = [
  ['Home', '/'], ['Jobsuche', '/jobsuche'], ['Training', '/training'], ['Musik', '/musik'], ['Kalender', '/kalender'],
  ['Analyse', '/analyse'], ['Finanzen', '/finanzen'], ['Terminal', '/terminal'],
]
type KatId = 'ich' | 'praxen' | 'angebote' | 'post' | 'sport'
const KATEGORIEN: { id: KatId; titel: string; icon: IconName; farbe: string }[] = [
  { id: 'praxen', titel: 'Bewerbungen', icon: 'buch', farbe: '#f27ba5' },
  { id: 'angebote', titel: 'Mögliche Jobs', icon: 'sack', farbe: '#8be3a0' },
  { id: 'post', titel: 'Neue Praxen', icon: 'brief', farbe: '#f3c14b' },
  { id: 'ich', titel: 'Persönlich', icon: 'pfeil', farbe: '#3fe0c5' },
  { id: 'sport', titel: 'Sport', icon: 'hantel', farbe: '#b7c0fb' },
]
const ABRUF_MS = 10 * 60 * 1000
const istJob = (o: JobOrt) => o.typ === 'praxis' && (o.status === 'Pending' || o.status === 'Angebot')

export function Jobsuche({ start }: { start: JobDaten }) {
  const [daten, setDaten] = useState(start)
  const [kat, setKat] = useState<KatId>('praxen')
  const [menue, setMenue] = useState(true)
  const [ortId, setOrtId] = useState<string | null>(null)
  const [thread, setThread] = useState<string | null>(null)
  const [handy, setHandy] = useState(false)
  const [entwurf, setEntwurf] = useState<Entwurf | null>(null)
  const [quelle, setQuelle] = useState<JobMail | null>(null)
  const [importOffen, setImportOffen] = useState(false)
  const [setzen, setSetzen] = useState(false)
  const [dreiD, setDreiD] = useState(true)
  const [route, setRoute] = useState<Route>(null)
  const [zentrieren, setZentrieren] = useState(0)
  const [meldung, setMeldung] = useState('')
  const [banner, setBanner] = useState<{ text: string; farbe: string; unten: string } | null>(null)
  const [holt, setHolt] = useState(false)
  const [uhr, setUhr] = useState('')
  const [breite, setBreite] = useState(1400)

  const { orte, mails, gmail } = daten
  const ort = orte.find((o) => o.id === ortId) ?? null
  const zuhause = orte.find((o) => o.typ === 'zuhause') ?? null
  const praxen = useMemo(() => orte.filter((o) => o.typ === 'praxis'), [orte])
  const neuIds = useMemo(() => new Set(mails.flatMap((m) => (!m.gelesen && m.praxis_id ? [m.praxis_id] : []))), [mails])
  const offenePost = useMemo(() => {
    const proThread = new Map<string, JobMail>()
    for (const m of mails) if (!m.praxis_id) proThread.set(m.thread_id, m)
    return [...proThread.values()].reverse()
  }, [mails])
  const postNeu = offenePost.some((m) => !m.gelesen)
  const jobs = praxen.filter(istJob).length
  const verlauf = useMemo(
    () => mails.filter((m) => (thread ? m.thread_id === thread : ortId !== null && m.praxis_id === ortId)),
    [mails, thread, ortId],
  )

  const laden = useCallback(async () => {
    const r = await api<JobDaten>('/api/jobs')
    if (r.ok) setDaten(r.daten)
    else setMeldung(r.fehler)
  }, [])

  const laeuft = useRef(false)
  const abrufen = useCallback(async (vonHand: boolean) => {
    if (laeuft.current) return
    laeuft.current = true
    setHolt(true)
    const r = await api<{ neu: number }>('/api/jobs/sync', 'POST')
    laeuft.current = false
    setHolt(false)
    if (r.ok && (vonHand || r.daten.neu)) setMeldung(r.daten.neu ? `${r.daten.neu} neue Mails` : 'Keine neuen Mails')
    if (!r.ok && vonHand) setMeldung(r.fehler)
    await laden()
  }, [laden])

  // Automatischer Mail-Abruf, solange die Seite offen ist, höchstens alle 10 Minuten.
  const verbunden = !!gmail && !gmail.fehler
  const letzter = useRef(0)
  useEffect(() => { letzter.current = gmail?.letzter_sync ? Date.parse(gmail.letzter_sync) : 0 }, [gmail])
  useEffect(() => {
    if (!verbunden) return
    const pruefe = () => {
      if (!document.hidden && Date.now() - letzter.current > ABRUF_MS) {
        letzter.current = Date.now()
        void abrufen(false)
      }
    }
    pruefe()
    const id = setInterval(pruefe, 60_000)
    return () => clearInterval(id)
  }, [verbunden, abrufen])

  useEffect(() => {
    const tick = () => setUhr(new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }))
    const gross = () => setBreite(window.innerWidth)
    tick()
    gross()
    const id = setInterval(tick, 20_000)
    window.addEventListener('resize', gross)
    return () => { clearInterval(id); window.removeEventListener('resize', gross) }
  }, [])

  useEffect(() => {
    if (!meldung) return
    const id = setTimeout(() => setMeldung(''), 6000)
    return () => clearTimeout(id)
  }, [meldung])

  const ungelesen = handy ? verlauf.filter((m) => !m.gelesen).map((m) => m.id).join('|') : ''
  useEffect(() => {
    if (!ungelesen) return
    const ids = ungelesen.split('|')
    setDaten((d) => ({ ...d, mails: d.mails.map((m) => (ids.includes(m.id) ? { ...m, gelesen: true } : m)) }))
    void api('/api/jobs/mail', 'PATCH', { ids }).then((r) => { if (!r.ok) setMeldung(r.fehler) })
  }, [ungelesen])

  const waehle = useCallback((id: string) => {
    setOrtId(id)
    setThread(null)
    setRoute(null)
    setHandy((h) => h && orte.find((o) => o.id === id)?.typ === 'praxis')
  }, [orte])

  const ersetze = (o: JobOrt) =>
    setDaten((d) => ({ ...d, orte: [...d.orte.filter((x) => x.id !== o.id), o].sort((a, b) => a.name.localeCompare(b.name, 'de')) }))

  function bearbeite(e: Entwurf, mail: JobMail | null = null) {
    setHandy(false)
    setImportOffen(false)
    setQuelle(mail)
    setEntwurf(e)
  }

  async function status(s: JobStatus) {
    if (!ort || ort.status === s) return
    const r = await api<JobOrt>(`/api/jobs/${ort.id}`, 'PATCH', { status: s })
    if (!r.ok) return setMeldung(r.fehler)
    ersetze(r.daten)
    if (s === 'Angebot') setBanner({ text: 'Job klar', farbe: '#8be3a0', unten: ort.name })
    if (s === 'Absage') setBanner({ text: 'Abgelehnt', farbe: '#ef6a6a', unten: 'Weiter zur nächsten Praxis' })
  }

  async function routeUmschalten() {
    if (route) return setRoute(null)
    if (!zuhause || zuhause.lat === null) {
      setMeldung('Trag zuerst dein Zuhause ein')
      return bearbeite(zuhause ?? { typ: 'zuhause', name: 'Zuhause' })
    }
    if (!ort || ort.lat === null) return setMeldung('Dieser Ort hat noch keinen Punkt auf der Karte')
    const SCHLUESSEL = 'jobsuche-route-ok'
    if (!localStorage.getItem(SCHLUESSEL)) {
      if (!window.confirm('Für die Route gehen die Koordinaten von deinem Zuhause und der Praxis an den Dienst router.project-osrm.org. Einverstanden?')) return
      localStorage.setItem(SCHLUESSEL, '1')
    }
    try {
      const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${zuhause.lng},${zuhause.lat};${ort.lng},${ort.lat}?overview=full&geometries=geojson`)
      if (!r.ok) throw new Error(`OSRM ${r.status}`)
      const [weg] = (await r.json()).routes
      setRoute({ linie: weg.geometry, minuten: Math.round(weg.duration / 60), km: Math.round(weg.distance / 1000) })
    } catch (err) {
      console.error('[route]', err)
      setMeldung('Route gerade nicht verfügbar')
    }
  }

  const fensterOffen = !!entwurf || importOffen
  const kannMail = ort?.typ === 'praxis' || !!thread
  const tasten: { k: string; text: string; aus?: boolean; tun: () => void }[] = [
    { k: 'E', text: 'Nachrichten', aus: !kannMail, tun: () => setHandy(true) },
    { k: 'B', text: 'Infos bearbeiten', aus: !ort, tun: () => ort && bearbeite(ort) },
    { k: 'R', text: route ? 'Route entfernen' : 'Route setzen', aus: !ort || ort.typ === 'zuhause', tun: () => void routeUmschalten() },
    { k: 'V', text: dreiD ? '2D-Ansicht' : '3D-Ansicht', tun: () => setDreiD((d) => !d) },
    { k: 'C', text: 'Zentrieren', tun: () => setZentrieren((z) => z + 1) },
    { k: 'X', text: menue ? 'Menü schließen' : 'Menü öffnen', tun: () => setMenue((m) => !m) },
  ]
  const kurz = useRef(tasten)
  useEffect(() => { kurz.current = tasten })
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setBanner(null); setHandy(false); setSetzen(false); return }
      if (e.ctrlKey || e.metaKey || e.altKey || fensterOffen) return
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
      const t = kurz.current.find((x) => x.k.toLowerCase() === e.key.toLowerCase())
      if (t && !t.aus) { e.preventDefault(); t.tun() }
    }
    window.addEventListener('keydown', taste)
    return () => window.removeEventListener('keydown', taste)
  }, [fensterOffen])

  const zeile = (o: JobOrt) => (
    <button key={o.id} type="button" className={`g-zeile${o.id === ortId ? ' an' : ''}`} onClick={() => waehle(o.id)}>
      <Kachel a={aussehen(o)} />
      {neuIds.has(o.id) && <span className="g-punkt" title="Neue Mail" />}
      <span className="name">{o.name}</span>
      {o.lat === null && <small>ohne Punkt</small>}
    </button>
  )
  const leer = (text: string) => <p className="g-matt">{text}</p>
  const aktiv = KATEGORIEN.find((k) => k.id === kat) ?? KATEGORIEN[0]

  return (
    <div className="gta">
      <JobKarte
        orte={orte} wahlId={ortId} neuIds={neuIds} dreiD={dreiD} route={route} setzen={setzen} zentrieren={zentrieren}
        randLinks={breite > 640 && menue ? 350 : 0}
        randRechts={breite > 1000 && (handy || fensterOffen) ? 380 : 0}
        onWahl={waehle}
        onSetzen={(p) => { setEntwurf((e) => e && { ...e, ...p }); setSetzen(false) }}
      />

      <div className="g-oben">
        <time>{uhr}</time>
        <nav>{TABS.map(([t, href]) => <Link key={href} href={href} aria-current={href === '/jobsuche' ? 'page' : undefined}>{t}</Link>)}</nav>
        <span />
      </div>
      {!handy && !fensterOffen && (
        <div className="g-stand"><div>$ {jobs}</div><small>{jobs === 1 ? 'Möglicher Job' : 'Mögliche Jobs'}</small></div>
      )}

      <section className={`g-index${menue ? '' : ' zu'}`}>
        <div className="g-rail">
          {KATEGORIEN.map((k) => (
            <button
              key={k.id} type="button" title={k.titel} aria-label={k.titel} aria-pressed={k.id === kat}
              className={(k.id === 'praxen' && neuIds.size) || (k.id === 'post' && postNeu) ? 'neu' : ''}
              style={{ '--f': k.farbe } as React.CSSProperties}
              onClick={() => { setKat(k.id); setMenue(true) }}
            >
              <span><Icon name={k.icon} /></span>
            </button>
          ))}
        </div>
        {menue && (
          <div className="g-innen">
            <h1>{aktiv.titel}</h1>
            {kat === 'praxen' && (
              <>
                <div className="g-reihe">
                  <button type="button" className="g-knopf pink" onClick={() => bearbeite({ typ: 'praxis', status: 'Offen' })}>Neue Praxis</button>
                  <button type="button" className="g-knopf" onClick={() => { setEntwurf(null); setHandy(false); setImportOffen(true) }}>Google Maps Import</button>
                </div>
                {!praxen.length && leer('Noch keine Praxen. Importiere deine markierten Orte oder leg die erste von Hand an.')}
                {STATUS.map((s) => {
                  const l = praxen.filter((p) => p.status === s)
                  return l.length > 0 && <div key={s}><h2>{s} <span>{l.length}</span></h2>{l.map(zeile)}</div>
                })}
              </>
            )}
            {kat === 'angebote' && (jobs ? praxen.filter(istJob).map(zeile) : leer('Sobald eine Praxis antwortet, taucht sie hier auf.'))}
            {kat === 'post' && (offenePost.length
              ? offenePost.map((m) => (
                <button key={m.thread_id} type="button" className={`g-zeile${m.thread_id === thread ? ' an' : ''}`} onClick={() => { setOrtId(null); setRoute(null); setThread(m.thread_id); setHandy(true) }}>
                  <Kachel a={BRIEF} />
                  {!m.gelesen && <span className="g-punkt" />}
                  <span className="name">{m.von_name ?? m.von_email}<small>{m.betreff}</small></span>
                </button>
              ))
              : leer('Hier landen Mails, die nach einer Praxis aussehen, aber noch keiner zugeordnet sind.'))}
            {kat === 'ich' && (zuhause ? zeile(zuhause) : <button type="button" className="g-knopf pink" onClick={() => bearbeite({ typ: 'zuhause', name: 'Zuhause' })}>Zuhause eintragen</button>)}
            {kat === 'sport' && (
              <>
                {orte.filter((o) => o.typ === 'fitx').map(zeile)}
                <div className="g-reihe"><button type="button" className="g-knopf" onClick={() => bearbeite({ typ: 'fitx', name: 'FitX ' })}>FitX hinzufügen</button></div>
              </>
            )}
            <div className="g-post">
              {gmail ? (
                <>
                  <p>{gmail.email}<br /><small>{gmail.fehler ?? (gmail.letzter_sync ? `Abgerufen ${new Date(gmail.letzter_sync).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Noch nicht abgerufen')}</small></p>
                  {gmail.fehler && <code>node scripts/gmail-login.mjs</code>}
                  <button type="button" className="g-knopf" disabled={holt} onClick={() => void abrufen(true)}>{holt ? 'Wird abgerufen…' : 'Mails abrufen'}</button>
                </>
              ) : (
                <><p>Gmail ist noch nicht verbunden. Starte im Projektordner:</p><code>node scripts/gmail-login.mjs</code></>
              )}
            </div>
          </div>
        )}
      </section>

      {!handy && !fensterOffen && (
        <div className="g-tasten">
          {tasten.map((t) => <button key={t.k} type="button" disabled={t.aus} onClick={t.tun}>{t.text}<kbd>{t.k}</kbd></button>)}
        </div>
      )}

      {handy && kannMail && (
        <MailHandy
          key={thread ?? ortId}
          praxis={thread ? null : ort} mails={verlauf} praxen={praxen} gmail={gmail}
          onStatus={status} onBearbeiten={() => ort && bearbeite(ort)} onNeuLaden={laden} onZu={() => setHandy(false)}
          onAnlegen={(m) => bearbeite({ typ: 'praxis', status: 'Pending', name: m.von_name ?? '', email: m.richtung === 'ein' ? m.von_email : m.an_email }, m)}
        />
      )}
      {entwurf && (
        <OrtFenster
          key={entwurf.id ?? 'neu'} start={entwurf} versteckt={setzen} onAendern={setEntwurf} onSetzen={() => setSetzen(true)}
          onZu={() => { setEntwurf(null); setSetzen(false) }}
          onFertig={async (o) => {
            ersetze(o)
            setEntwurf(null)
            waehle(o.id)
            if (quelle) {
              const r = await api(`/api/jobs/mail/${encodeURIComponent(quelle.id)}`, 'PATCH', { praxis_id: o.id })
              if (!r.ok) setMeldung(r.fehler)
              setQuelle(null)
            }
            setMeldung('Gespeichert')
            await laden()
          }}
          onGeloescht={(id) => { setDaten((d) => ({ ...d, orte: d.orte.filter((o) => o.id !== id) })); setEntwurf(null); setOrtId(null); setRoute(null); setMeldung('Gelöscht') }}
        />
      )}
      {importOffen && (
        <ImportFenster vorhanden={orte} onZu={() => setImportOffen(false)} onFertig={(t) => { setImportOffen(false); setMeldung(t); void laden() }} />
      )}

      {setzen && <div className="g-meldung">Klick auf die Karte, um den Punkt zu setzen <button type="button" onClick={() => setSetzen(false)}>Abbrechen</button></div>}
      {meldung && !setzen && <div className="g-meldung" role="status">{meldung}</div>}
      {banner && <button type="button" className="g-banner" onClick={() => setBanner(null)} style={{ '--f': banner.farbe } as React.CSSProperties}><b>{banner.text}</b><span>{banner.unten}</span></button>}
    </div>
  )
}
E
cat > app/jobsuche/page.tsx <<'E'
import type { Metadata } from 'next'
import { Jobsuche } from '@/components/jobsuche/Jobsuche'
import { ladeJobDaten } from '@/lib/jobsuche'

export const metadata: Metadata = { title: 'Jobsuche' }
export const dynamic = 'force-dynamic'

export default async function JobsuchePage() {
  return <Jobsuche start={await ladeJobDaten()} />
}
E
cat > components/jobsuche/jobsuche.css <<'E'
/* Jobsuche im Stil der GTA-6-Karte. Alles hängt an .gta bzw. g-*, der Rest des Dashboards bleibt unberührt. */
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bowlby+One&family=Lexend:wght@300;400;500&display=swap');

.gta{
  --glas:rgba(38,36,62,.84);--glas2:rgba(44,42,70,.96);--tinte:#1b1a2b;--matt:#c5c4d6;
  --pink:#f27ba5;--tuerkis:#3fe0c5;--cash:#8be3a0;--gelb:#f3c14b;--rot:#ef6a6a;
  --kopf:'Bebas Neue','Arial Narrow',sans-serif;--text:'Lexend',system-ui,sans-serif;--geld:'Bowlby One',Impact,sans-serif;
  position:fixed;inset:0;overflow:hidden;background:#24264a;color:#fff;font:300 15px/1.45 var(--text)
}
.gta h1,.gta h2,.gta h3{color:inherit;font-family:var(--kopf);font-weight:400;margin:0}
.gta p{margin:0}
.gta button,.gta input,.gta textarea,.gta select{font:inherit;color:inherit}
.gta button{cursor:pointer;border:0;background:none;padding:0}
.gta button:disabled{cursor:default;opacity:.45}
.gta svg{display:block;width:100%;height:100%;fill:currentColor}
.gta :focus-visible{outline:2px solid var(--tuerkis);outline-offset:2px}
.gta code{display:block;background:#0000004d;padding:8px 10px;font:400 13px/1.4 ui-monospace,Consolas,monospace;user-select:all;overflow-wrap:anywhere}
.g-matt{color:var(--matt)}.g-matt.klein{font-size:12.5px}.g-gut{color:var(--cash)}
.gta .g-innen>.g-matt{padding:12px 10px}
.g-fehler{color:#ffb4b4}.g-handy .g-fehler{color:#a51d2d}

.g-karte{position:absolute;inset:0}
.g-karte.setzen,.g-karte.setzen .maplibregl-canvas-container,.g-karte.setzen .g-pin{cursor:crosshair}
.g-laden{position:absolute;inset:0;display:grid;place-items:center;font:400 26px/1.2 var(--kopf);text-align:center;padding:20px}

.g-oben{position:absolute;inset:0 0 auto 0;height:66px;background:var(--glas);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 26px;z-index:5}
.g-oben time{font-size:17px}
.g-oben nav{display:flex;align-items:center;gap:26px}
.g-oben a{font:400 22px/1 var(--kopf);letter-spacing:.02em;padding:8px 0 6px;border-bottom:3px solid transparent;color:#fff;text-decoration:none;white-space:nowrap}
.g-oben a:hover{color:var(--pink)}
.g-oben a[aria-current]{color:var(--pink);border-color:var(--pink)}
.g-stand{position:absolute;right:26px;top:84px;text-align:right;z-index:3;pointer-events:none}
.g-stand div{font:400 23px/1 var(--geld);-webkit-text-stroke:6px #111;paint-order:stroke fill}
.g-stand small{display:block;font:400 19px/1.1 var(--kopf);margin-top:6px;color:var(--cash);-webkit-text-stroke:4px #111;paint-order:stroke fill}

.g-index{position:absolute;left:0;top:66px;bottom:0;display:flex;background:linear-gradient(90deg,rgba(34,32,56,.95),rgba(46,42,70,.88));width:350px;z-index:4}
.g-index.zu{bottom:auto;top:82px;left:14px;width:54px;background:var(--glas)}
.g-rail{width:54px;flex:none;padding:68px 0 0}
.zu .g-rail{padding:6px 0}
.gta .g-rail button{position:relative;width:54px;height:46px;display:grid;place-items:center;border-left:4px solid transparent}
.g-rail svg{width:23px;height:23px}
.g-rail button span{width:36px;height:36px;display:grid;place-items:center}
.g-rail button:hover span{background:#ffffff2e}
.gta .g-rail button[aria-pressed=true]{border-left-color:var(--f)}
.g-rail button[aria-pressed=true] span{background:#fff;color:var(--tinte)}
.g-rail button.neu::after,.g-punkt{content:'';width:8px;height:8px;background:var(--gelb);border-radius:50%;flex:none}
.g-rail button.neu::after{position:absolute;right:4px;top:4px}
.g-innen{flex:1;min-width:0;margin-top:58px;padding:0 18px 18px 4px;overflow:auto;display:flex;flex-direction:column}
.gta .g-innen h1{font-size:32px;line-height:1;position:absolute;left:20px;top:18px}
.gta .g-innen h2{font-size:19px;line-height:1;margin:20px 0 6px 10px;padding-bottom:7px;border-bottom:1px solid #ffffff30}
.g-innen h2 span{color:var(--matt)}
.gta .g-zeile{width:100%;display:flex;align-items:center;gap:10px;min-height:42px;padding:5px 10px;text-align:left;font-size:15.5px;border-bottom:1px solid #ffffff17}
.gta .g-zeile:hover{background:#ffffff1c}
.gta .g-zeile.an{background:linear-gradient(90deg,#fff 45%,#ffffff66);color:var(--tinte);font-weight:400}
.g-zeile .name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-zeile small{font-size:12px;opacity:.8}.g-zeile .name small{display:block;overflow:hidden;text-overflow:ellipsis}
.g-post{margin-top:auto;padding:26px 10px 0;display:grid;gap:9px;font-size:14px}
.g-reihe{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:4px 0}
.gta .g-innen>.g-knopf{align-self:flex-start;margin-top:4px}
.gta .g-knopf{font:400 19px/1 var(--kopf);padding:10px 13px 8px;background:#ffffff24}
.gta .g-knopf:not(:disabled):hover{background:#ffffff40}
.gta .g-knopf.pink{background:var(--pink);color:var(--tinte)}
.gta .g-knopf.pink:not(:disabled):hover{background:#ff9dbf}
.gta .g-knopf.rot{background:none;color:#ffb4b4;margin-right:auto}

.g-ic{flex:none;width:26px;height:26px;border-radius:7px;background:var(--f);color:var(--i);border:2px solid #1b1a2b;display:grid;place-items:center;padding:3px}
.gta .g-pin{width:34px;height:34px;border-radius:9px;background:var(--f);color:var(--i);border:3px solid #1b1a2b;padding:4px}
.gta .g-pin.rund{border-radius:50%}
.gta .g-pin.klein{width:28px;height:28px;border-width:2px;border-radius:7px;padding:3px}
.g-pin.an::before{content:'';position:absolute;inset:-11px;border-radius:50%;border:3px solid #fff;mask:conic-gradient(#000 0 60deg,#0000 0 90deg,#000 0 150deg,#0000 0 180deg,#000 0 240deg,#0000 0 270deg,#000 0 330deg,#0000 0)}
.g-marke{position:absolute;right:-7px;top:-7px;width:13px;height:13px;border-radius:50%;background:var(--gelb);border:2px solid #1b1a2b}
.g-km{position:absolute;top:calc(100% + 12px);left:50%;transform:translateX(-50%);white-space:nowrap;font:500 13px/1 var(--text);color:#fff;-webkit-text-stroke:4px #222;paint-order:stroke fill}
.gta .g-popup{max-width:none!important;z-index:3;pointer-events:none}
.gta .g-popup .maplibregl-popup-tip{display:none}
.gta .g-popup .maplibregl-popup-content{padding:0;background:none;box-shadow:none;border-radius:0}
.g-info{width:340px;max-width:calc(100vw - 90px);background:rgba(52,50,80,.93);border-top:3px solid var(--f);padding:10px 14px 13px;font:300 15px/1.45 var(--text);color:#fff}
.g-info-kopf{display:flex;gap:10px;align-items:center;margin-bottom:8px}
.g-info-kopf .g-ic{width:34px;height:34px}
.gta .g-info h3{font-size:24px;line-height:1;text-wrap:balance}
.gta .g-info p{margin-bottom:5px}
.g-info-fuss{display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin-top:9px;font:400 17px/1 var(--kopf)}
.g-info-fuss b{font-weight:400;color:var(--f)}

.g-tasten{position:absolute;right:24px;bottom:48px;display:grid;gap:11px;justify-items:end;z-index:3}
.gta .g-tasten button{display:flex;align-items:center;gap:10px;font:400 20px/1 var(--kopf);-webkit-text-stroke:4px #222c;paint-order:stroke fill}
.g-tasten kbd{-webkit-text-stroke:0;min-width:24px;height:24px;border-radius:50%;background:#fff;color:var(--tinte);display:grid;place-items:center;font:500 12px/1 var(--text)}
.gta .g-tasten button:not(:disabled):hover{color:var(--pink)}

/* Fenster zum Eingeben und Importieren */
.g-fenster{position:absolute;right:20px;top:82px;bottom:20px;width:min(440px,calc(100vw - 24px));background:var(--glas2);border-top:3px solid var(--pink);z-index:6;display:flex;flex-direction:column}
.g-fenster.breit{width:min(520px,calc(100vw - 24px))}
.g-fenster>header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:15px 18px 8px}
.gta .g-fenster h2{font-size:30px;line-height:1;text-wrap:balance}
.gta .g-zu{width:36px;height:36px;font-size:25px;line-height:1;flex:none}
.gta .g-zu:hover{background:#8885}
.g-fenster-inhalt{flex:1;overflow:auto;padding:6px 18px 16px;display:flex;flex-direction:column;gap:12px}
.g-fenster>footer{display:flex;justify-content:flex-end;gap:10px;padding:12px 18px;border-top:1px solid #ffffff2b}
.g-feld{display:grid;gap:4px;font-size:13.5px;color:var(--matt)}
.gta .g-feld input,.gta .g-feld textarea{background:#ffffff17;border:1px solid #ffffff38;padding:9px 10px;color:#fff;font-size:15px;width:100%;border-radius:0;color-scheme:dark}
.gta .g-feld ::placeholder{color:#a9a7c0}
.g-feld textarea{resize:vertical}
.g-zwei{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.g-status{border:0;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:5px;min-width:0}
.g-status legend{font-size:13.5px;color:var(--matt);margin-bottom:5px}
.gta .g-status button{font:400 18px/1 var(--kopf);padding:9px 11px 7px;background:#ffffff1f}
.gta .g-status button[aria-pressed=true]{background:#fff;color:var(--tinte)}
.g-schritte{margin:0;padding-left:22px;display:grid;gap:9px;list-style:decimal}
.g-schritte a{color:var(--tuerkis);text-decoration:underline}
.g-datei{display:grid;gap:8px;background:#ffffff17;padding:16px;font:400 20px/1 var(--kopf)}
.g-datei input{font:400 14px/1.3 var(--text)!important}
.g-funde{list-style:none;margin:0;padding:0}
.g-funde li{display:flex;gap:10px;align-items:center;border-bottom:1px solid #ffffff1f;padding:8px 0}
.g-funde label{flex:1;min-width:0;display:flex;gap:10px;align-items:center;cursor:pointer}
.g-funde input{width:18px;height:18px;accent-color:var(--pink);flex:none}
.g-funde label span{min-width:0}.g-funde b{font-weight:400;display:block}
.g-funde small{color:var(--matt);display:block;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gta .g-funde select{background:#3b3959;border:1px solid #ffffff38;padding:6px}

.g-handy{position:absolute;right:44px;bottom:-14px;width:344px;height:min(720px,calc(100vh - 92px));background:#f4f2f7;color:#1b1a2b;border:10px solid #14131d;border-bottom-width:24px;border-radius:44px;z-index:6;display:flex;flex-direction:column;overflow:hidden}
.g-handy-kopf{background:#fff;padding:18px 14px 11px;display:flex;gap:11px;align-items:center;border-bottom:1px solid #dcd9e4}
.g-handy-kopf .g-ic{width:40px;height:40px}
.g-handy-kopf>div{min-width:0;flex:1}
.gta .g-handy h3{font:500 16px/1.2 var(--text)}
.g-handy-kopf small{color:#5f5c72;font-size:12.5px;overflow-wrap:anywhere}
.g-handy-status{display:flex;gap:5px;padding:10px 12px 0;flex-wrap:wrap}
.gta .g-handy-status button,.gta .g-handy-status select{font:400 16px/1 var(--kopf);padding:7px 8px 5px;background:#e2dfea;border:0;border-radius:7px;max-width:100%}
.gta .g-handy-status button[aria-pressed=true]{background:#1b1a2b;color:#fff}
.gta .g-handy-status .bearbeiten{background:#c9f3ea}
.g-chat{flex:1;min-height:90px;overflow:auto;padding:13px;display:flex;flex-direction:column;gap:9px;font-weight:400;font-size:14px}
.g-msg{background:#e2dfea;border-radius:17px;padding:9px 13px;max-width:90%;white-space:pre-wrap;overflow-wrap:anywhere}
.g-msg.aus{align-self:flex-end;background:#ffc3d8}
.g-msg b{display:block;font-weight:500;margin-bottom:3px}
.g-msg small{display:block;color:#5f5c72;font-size:11px;margin-top:3px}
.gta .g-leer{margin:auto;text-align:center;color:#5f5c72;max-width:24ch}
.g-tippen{display:grid;gap:8px;padding:10px 12px 14px;background:#fff;font-weight:400;font-size:13.5px}
.g-tippen code{background:#e2dfea}
.gta .g-tippen input:not([type=file]),.gta .g-tippen textarea{border:1px solid #bdb8cb;border-radius:12px;padding:8px 11px;font-size:14px;background:#fff;width:100%}
.g-tippen textarea{height:96px;resize:none}
.g-anhang{position:relative;overflow:hidden;font-size:13px;background:#e2dfea;border-radius:10px;padding:7px 11px;cursor:pointer;text-overflow:ellipsis;white-space:nowrap}
.g-anhang input{position:absolute;inset:0;opacity:0;cursor:pointer}
.g-anhang:focus-within{outline:2px solid #1b1a2b}
.gta .g-senden{background:var(--pink);border-radius:14px;padding:12px;font:400 20px/1 var(--kopf);text-align:center}

.g-meldung{position:absolute;left:50%;top:84px;transform:translateX(-50%);z-index:8;background:#14131df2;border-left:4px solid var(--tuerkis);padding:11px 16px;font-size:15px;max-width:calc(100vw - 24px)}
.gta .g-meldung button{text-decoration:underline;margin-left:12px}
.gta .g-banner{position:absolute;inset:0;z-index:9;display:grid;place-content:center;text-align:center;background:linear-gradient(#0000,#12111fd9 32%,#12111fd9 68%,#0000);width:100%}
.g-banner b{font:400 clamp(40px,7.5vw,104px)/1 var(--geld);color:var(--f);-webkit-text-stroke:12px #111;paint-order:stroke fill;animation:g-rein .3s ease-out}
.g-banner span{font:400 30px/1.2 var(--kopf);margin-top:16px}
@keyframes g-rein{from{transform:scale(1.4);opacity:0}}

@media(max-width:1000px){
  .g-oben{grid-template-columns:minmax(0,1fr);padding:0 16px}.g-oben nav{overflow-x:auto;gap:20px}.g-oben time,.g-oben>span{display:none}
}
@media(max-width:640px){
  .g-index:not(.zu){width:100%;top:auto;height:48vh}
  .g-index:not(.zu) .g-rail{padding-top:50px}.g-innen{margin-top:48px}.gta .g-innen h1{top:13px}
  .g-index:not(.zu)~.g-tasten{bottom:calc(48vh + 12px);right:12px;gap:7px}.gta .g-tasten button{font-size:17px}
  .gta .g-popup{display:none}.g-stand{right:14px;top:78px}
  .g-handy{right:calc(50% - 168px);width:336px}.g-fenster{right:12px;top:74px;bottom:12px}
  .gta .g-feld input,.gta .g-feld textarea,.gta .g-tippen input,.gta .g-tippen textarea{font-size:16px}
}
@media(prefers-reduced-motion:reduce){.g-banner b{animation:none}}
E
npx tsc --noEmit 2>&1 | head -30; npx eslint components/jobsuche lib/jobsuche.ts lib/gmail.ts lib/takeout.ts app/jobsuche app/api/jobs 2>&1 | tail -30
