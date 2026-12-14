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
  zelle?: string // Lage-Kennung aus dem Google-Link, siehe ausZelle()
}

const HILBERT = [[0, 1, 3, 2], [0, 2, 3, 1], [3, 2, 0, 1], [3, 1, 0, 2]]
const DREHUNG = [1, 0, 0, 3]

/** Google-Links enthalten die Lage als S2-Zelle (0x…:0x…, erster Teil). Rechnet sie in Koordinaten um. */
function ausZelle(hex: string): { lat: number; lng: number } | null {
  const bits = BigInt(hex).toString(2).padStart(64, '0')
  const stufe = (bits.lastIndexOf('1') - 3) / 2
  const seite = parseInt(bits.slice(0, 3), 2)
  if (bits.length !== 64 || seite > 5 || !Number.isInteger(stufe) || stufe < 12) return null
  let [i, j, o] = [0, 0, seite & 1]
  for (let k = 0; k < stufe; k++) {
    const p = parseInt(bits.slice(3 + 2 * k, 5 + 2 * k), 2)
    const ij = HILBERT[o][p]
    i = i * 2 + (ij >> 1)
    j = j * 2 + (ij & 1)
    o ^= DREHUNG[p]
  }
  const st = (n: number) => {
    const s = (n + 0.5) / 2 ** stufe
    return s >= 0.5 ? (4 * s * s - 1) / 3 : (1 - 4 * (1 - s) ** 2) / 3
  }
  const [u, v] = [st(i), st(j)]
  const [x, y, z] = [[1, u, v], [-u, 1, v], [-u, -v, 1], [-1, -v, -u], [v, -1, -u], [v, u, -1]][seite]
  const grad = (rad: number) => Number(((rad * 180) / Math.PI).toFixed(6))
  return { lat: grad(Math.atan2(z, Math.hypot(x, y))), lng: grad(Math.atan2(y, x)) }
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
  const [, zelle, hex] = url.match(/(0x[0-9a-f]+):(0x[0-9a-f]+)/i) ?? []
  const cid = url.match(/[?&]cid=(\d+)/)?.[1] ?? (hex ? BigInt(hex).toString() : null)
  const zuhause = /^(zuhause|zu hause|home|startseite)$/i.test(n)
  const typ: JobOrtTyp = zuhause ? 'zuhause' : /fit\s?x\b/i.test(n) ? 'fitx' : 'praxis'
  return {
    name: zuhause ? 'Zuhause' : n, adresse: rest.adresse?.trim() || null, lat, lng,
    google_url: cid ? `https://maps.google.com/?cid=${cid}` : /^https?:/.test(url) ? url : `import:${n}|${lat}|${lng}`,
    notizen: rest.notiz?.trim() || null,
    typ,
    // Zuhause nie automatisch anhaken, der Eintrag in Google kann veraltet sein.
    gewaehlt: typ === 'fitx' || (typ === 'praxis' && PRAXIS.test(n)),
    zelle,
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
  if (/rezension|bewertung|review/i.test(name)) return []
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
    if (!alt) { eindeutig.set(f.google_url, f); continue }
    // Die Fassung mit Standort gewinnt, Adresse und Notiz kommen notfalls aus der anderen.
    const [basis, rest] = alt.lat === null && f.lat !== null ? [f, alt] : [alt, f]
    eindeutig.set(f.google_url, { ...basis, adresse: basis.adresse ?? rest.adresse, notizen: basis.notizen ?? rest.notizen, zelle: basis.zelle ?? rest.zelle })
  }
  // Erst nach dem Zusammenführen berechnen, damit echte Koordinaten aus der Datei Vorrang haben.
  const orte = [...eindeutig.values()].map((f) => (f.lat === null && f.zelle ? { ...f, ...ausZelle(f.zelle) } : f))
  return orte.sort((a, b) => Number(b.gewaehlt) - Number(a.gewaehlt) || a.name.localeCompare(b.name, 'de'))
}
