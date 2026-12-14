import { NextRequest, NextResponse } from 'next/server'

/** Adresse oder Praxisname in Koordinaten umwandeln (OpenStreetMap). Max. 1 Anfrage/Sekunde, das regelt der Aufrufer. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim().slice(0, 300)
  if (!q) return NextResponse.json({ error: 'Suchtext fehlt' }, { status: 400 })

  // Praxen liegen in Deutschland, eigene Orte können überall sein.
  const welt = req.nextUrl.searchParams.get('welt') === '1'
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({
    q, format: 'jsonv2', limit: '1', ...(welt ? {} : { countrycodes: 'de' }), 'accept-language': 'de',
    viewbox: '10.7,48.7,12.5,47.5', // Raum München bevorzugen
  }).toString()

  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'map-dashboard/1.0' },
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) throw new Error(`Nominatim ${r.status}`)
    const [treffer] = (await r.json()) as { lat: string; lon: string; display_name: string }[]
    if (!treffer) return NextResponse.json({ treffer: null })
    return NextResponse.json({
      treffer: { lat: Number(treffer.lat), lng: Number(treffer.lon), adresse: treffer.display_name },
    })
  } catch (err) {
    console.error('[jobs/geocode] error:', err)
    return NextResponse.json({ error: 'Adresssuche gerade nicht erreichbar' }, { status: 502 })
  }
}
