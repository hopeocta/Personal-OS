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
  { id: 'post', titel: 'Postfach', icon: 'brief', farbe: '#f3c14b' },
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
  // Postfach: je Praxis (oder je Thread, solange keine zugeordnet ist) die letzte eingegangene Mail, neueste oben.
  // Reine eigene Bewerbungen ohne Praxis stehen unter „Bewerbungen“.
  const [post, gesendet] = useMemo(() => {
    const eingang = new Map<string, { mail: JobMail; neu: boolean }>()
    const mitAntwort = new Set<string>()
    const nurAus = new Map<string, JobMail>()
    for (const m of mails) {
      if (m.richtung === 'ein') {
        const key = m.praxis_id ?? m.thread_id
        const neu = !m.gelesen || !!eingang.get(key)?.neu
        eingang.delete(key)
        eingang.set(key, { mail: m, neu })
        mitAntwort.add(m.thread_id)
      } else if (!m.praxis_id) nurAus.set(m.thread_id, m)
    }
    return [[...eingang.values()].reverse(), [...nurAus.values()].filter((m) => !mitAntwort.has(m.thread_id)).reverse()]
  }, [mails])
  const postNeu = post.some((p) => p.neu)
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
  const mailZeile = (m: JobMail, neu = false) => {
    const praxis = praxen.find((p) => p.id === m.praxis_id)
    const oeffnen = () => {
      setRoute(null)
      setOrtId(praxis?.id ?? null)
      setThread(praxis ? null : m.thread_id)
      setHandy(true)
    }
    return (
      <button key={m.id} type="button" className={`g-zeile${(praxis ? praxis.id === ortId : m.thread_id === thread) ? ' an' : ''}`} onClick={oeffnen}>
        <Kachel a={praxis ? aussehen(praxis) : BRIEF} />
        {neu && <span className="g-punkt" title="Neue Mail" />}
        <span className="name">{praxis?.name ?? (m.richtung === 'aus' ? `An: ${m.an_email ?? 'unbekannt'}` : m.von_name ?? m.von_email)}<small>{m.betreff}</small></span>
        {!praxis && m.richtung === 'ein' && <small>unbekannt</small>}
      </button>
    )
  }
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
                {gesendet.length > 0 && <div><h2>Gesendet, Praxis fehlt noch <span>{gesendet.length}</span></h2>{gesendet.map((m) => mailZeile(m))}</div>}
                {STATUS.map((s) => {
                  const l = praxen.filter((p) => p.status === s)
                  return l.length > 0 && <div key={s}><h2>{s} <span>{l.length}</span></h2>{l.map(zeile)}</div>
                })}
              </>
            )}
            {kat === 'angebote' && (jobs ? praxen.filter(istJob).map(zeile) : leer('Sobald eine Praxis antwortet, taucht sie hier auf.'))}
            {kat === 'post' && (post.length
              ? post.map((p) => mailZeile(p.mail, p.neu))
              : leer('Hier landen alle Mails, die dir Praxen schreiben.'))}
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
          onAnlegen={(m) => bearbeite({ typ: 'praxis', status: m.richtung === 'ein' ? 'Pending' : 'Beworben', name: m.richtung === 'ein' ? m.von_name ?? '' : '', email: m.richtung === 'ein' ? m.von_email : m.an_email?.split(', ')[0] ?? null }, m)}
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
