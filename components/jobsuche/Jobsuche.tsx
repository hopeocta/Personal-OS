'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Kopf } from '@/components/gta/Rahmen'
import { offen, useProjekte } from '@/components/hobbys/daten'
import { HobbyListe } from '@/components/hobbys/HobbyListe'
import { leseAnfrage } from '@/lib/blzk'
import { localDateKey } from '@/lib/dateUtils'
import type { JobDaten, JobMail, JobOrt, JobRecherche, JobStatus, Termin, TerminWoche } from '@/lib/types'
import { JobKarte, type Route } from './JobKarte'
import { OrtFenster, type Entwurf } from './OrtFenster'
import { ImportFenster } from './ImportFenster'
import { BewerbungFenster } from './BewerbungFenster'
import { MailHandy } from './MailHandy'
import { PraxisInfo } from './PraxisInfo'
import { Erholung } from './Erholung'
import { Quests } from './Quests'
import { LetzteWoche, seitTagen, Sport } from './Sport'
import { abTag, useSport, useStrecken, type SportKarte, type Zeitraum } from './sportDaten'
import { Tagesquests } from './Tagesquests'
import { TerminFenster } from './TerminFenster'
import { amTag, ausTermin, istBald, langerTag, mitDatum, naechsteTage, neuerTermin, ortVon, zeitMinus, type OrtTermine, type TerminEntwurf } from './woche'
import { frageWeg, holeRoute, useWege, wegErlaubt, wegKey, type Art } from './wege'
import { ebeneVon, EBENEN, istSport, ladeAus, merkeAus, type Ebene } from './ebenen'
import { aussehen, BRIEF, Icon, Kachel, type IconName } from './icons'
import { STATUS, api } from './daten'

type KatId = 'woche' | 'quests' | 'ich' | 'praxen' | 'angebote' | 'post' | 'sport' | 'hobbys'
const KATEGORIEN: { id: KatId; titel: string; icon: IconName; farbe: string }[] = [
  { id: 'woche', titel: 'Nächste 2 Wochen', icon: 'kalender', farbe: '#ffffff' },
  { id: 'quests', titel: 'Quests', icon: 'stern', farbe: '#f7a56b' },
  { id: 'praxen', titel: 'Bewerbungen', icon: 'buch', farbe: '#f27ba5' },
  { id: 'angebote', titel: 'Mögliche Jobs', icon: 'sack', farbe: '#8be3a0' },
  { id: 'post', titel: 'Postfach', icon: 'brief', farbe: '#f3c14b' },
  { id: 'ich', titel: 'Persönlich', icon: 'pfeil', farbe: '#3fe0c5' },
  { id: 'sport', titel: 'Sport', icon: 'hantel', farbe: '#b7c0fb' },
  { id: 'hobbys', titel: 'Hobbys', icon: 'note', farbe: '#d9a5f5' },
]
const LEER: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }
const ABRUF_MS = 10 * 60 * 1000
const mitMail = (o: JobOrt | null | undefined) => o?.typ === 'praxis' || o?.typ === 'minijob'
const istJob = (o: JobOrt) => o.typ === 'praxis' && (o.status === 'Pending' || o.status === 'Angebot')

export function Jobsuche({ start }: { start: JobDaten }) {
  const [daten, setDaten] = useState(start)
  const [kat, setKat] = useState<KatId>('woche')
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
  const [breite, setBreite] = useState(1400)
  const [tage, setTage] = useState<string[]>([])
  const [jetzt, setJetzt] = useState('') // Uhrzeit beim letzten Laden
  const [woche, setWoche] = useState<TerminWoche | null>(null)
  const [wocheFehler, setWocheFehler] = useState('')
  const [termin, setTermin] = useState<TerminEntwurf | null>(null)
  const [wegOk, setWegOk] = useState(false)
  const [vorlage, setVorlage] = useState(start.vorlage)
  const [bewerbung, setBewerbung] = useState(false)
  const [sammel, setSammel] = useState<{ fertig: number; von: number } | null>(null)
  const sammelStopp = useRef(false)
  const [zeitraum, setZeitraum] = useState<Zeitraum>('monat')
  const [strecke, setStrecke] = useState<number | null>(null)
  const [ausgeblendet, setAusgeblendet] = useState<Ebene[]>([])

  const { orte, mails, gmail, unterlagen } = daten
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

  const ladeWoche = useCallback(async () => {
    const neu = naechsteTage(localDateKey(), 14)
    setTage(neu)
    setJetzt(new Date().toTimeString().slice(0, 5))
    const r = await api<TerminWoche>(`/api/termine?von=${neu[0]}&bis=${neu[13]}`)
    setWocheFehler(r.ok ? '' : r.fehler)
    if (r.ok) setWoche(r.daten)
  }, [])
  useEffect(() => {
    const sichtbar = () => { if (!document.hidden) void ladeWoche() }
    const id = setTimeout(() => { setWegOk(wegErlaubt()); setAusgeblendet(ladeAus()); sichtbar() })
    document.addEventListener('visibilitychange', sichtbar)
    return () => { clearTimeout(id); document.removeEventListener('visibilitychange', sichtbar) }
  }, [ladeWoche])

  const imTag = kat === 'woche'
  const imSport = kat === 'sport'
  const handyBreit = breite <= 640
  const [freiGewaehlt, setFrei] = useState(false)
  const frei = freiGewaehlt && handyBreit // nur am Handy: Karte ohne Schilder und Kästen
  // Die Knöpfe zum Ausblenden gibt es nur am Handy in der Übersicht.
  const mitEbenen = handyBreit && imTag
  const aus = useMemo(() => new Set<Ebene | null>(mitEbenen && !frei ? ausgeblendet : []), [mitEbenen, frei, ausgeblendet])
  function schalte(id: Ebene) {
    const neu = ausgeblendet.includes(id) ? ausgeblendet.filter((x) => x !== id) : [...ausgeblendet, id]
    setAusgeblendet(neu)
    merkeAus(neu)
  }
  const strecken = useStrecken(imSport)
  // Die Startansicht zeigt die Strecken der letzten sieben Tage, „Sport“ alle.
  const [vorWoche] = useState(() => seitTagen(6))
  const wochenStrecken = useStrecken(imTag, vorWoche)
  const { sport: sportStand } = useSport(true)
  const gym = useMemo(() => {
    const q = sportStand?.wochenquests.find((x) => x.titel === 'Krafttraining')
    if (!sportStand || !q) return null
    return { stand: q.stand, ziel: q.ziel, zuletzt: sportStand.letzte.find((a) => a.typ === 'strength_training')?.tag ?? null }
  }, [sportStand])
  const [geo, wochenGeo] = [strecken.geo, wochenStrecken.geo]
  const sportKarte = useMemo<SportKarte>(() => {
    if (imTag) return !aus.has('sport') && wochenGeo && { linien: wochenGeo.linien, gebiet: LEER, ab: '', wahl: strecke } || null
    return imSport && geo ? { linien: geo.linien, gebiet: geo.gebiet, ab: abTag(zeitraum), wahl: strecke } : null
  }, [imTag, imSport, geo, wochenGeo, zeitraum, strecke, aus])
  const imHobby = kat === 'hobbys'
  const hobbys = useProjekte(imHobby)
  const termine = useMemo(() => woche?.termine ?? [], [woche])
  const heute = tage[0] ?? ''
  const hatPunkt = (o: JobOrt | null) => !!o && o.lat !== null && o.lng !== null
  // Ohne passenden Ort steht ein Termin am Zuhause.
  const jeOrt = useMemo(() => {
    const karte = new Map<string, OrtTermine>()
    if (imHobby) {
      // Fotoprojekte bleiben auch fertig auf der Karte, als Erinnerung an den Ort.
      for (const p of hobbys.projekte ?? []) {
        if (p.ort_id && (offen(p) || (p.hobby === 'foto' && !p.geparkt))) karte.set(p.ort_id, { zeilen: [...(karte.get(p.ort_id)?.zeilen ?? []), p.titel], wichtig: false, bald: false })
      }
      return karte
    }
    const heim = orte.find((o) => o.typ === 'zuhause')
    for (const t of termine) {
      const fest = ortVon(t, orte)
      if (aus.has(istSport(t, fest) ? 'sport' : 'termine')) continue
      const o = fest && fest.lat !== null ? fest : heim ?? fest
      if (!o) continue
      const e = karte.get(o.id) ?? { zeilen: [], wichtig: false, bald: false }
      e.zeilen.push(mitDatum(t, heute))
      e.wichtig ||= t.wichtig
      e.bald ||= istBald(t, tage, jetzt)
      karte.set(o.id, e)
    }
    return karte
  }, [imHobby, hobbys.projekte, termine, orte, tage, heute, jetzt, aus])
  // Im Sport würden die Praxis-Pins die Strecken verdecken. Ein Ort mit sichtbarem Termin bleibt auch stehen, wenn seine Ebene aus ist.
  const kartenOrte = useMemo(
    () => orte.filter((o) => o.id === ortId || (imSport ? o.typ !== 'praxis' && o.typ !== 'minijob' : jeOrt.has(o.id) || !aus.has(ebeneVon(o)))),
    [imSport, orte, ortId, jeOrt, aus],
  )
  // Orte mit Terminen und Praxen, die sich gemeldet haben (dann auch Zuhause), damit die Karte sie alle im Bild zeigt. Text, damit gleiche Orte nicht neu zoomen.
  const rahmen = imTag ? orte.filter((o) => (jeOrt.has(o.id) || (istJob(o) && !aus.has('jobs')) || (jobs > 0 && !aus.has('jobs') && o.typ === 'zuhause')) && hatPunkt(o)).map((o) => `${o.lng},${o.lat}`).join(';') : ''

  // Wegzeiten ab Zuhause, erst nach Zustimmung.
  const ab = zuhause && zuhause.lat !== null && zuhause.lng !== null ? `${zuhause.lng},${zuhause.lat}` : ''
  const zielVon = (o: JobOrt | null) => (o && o.typ !== 'zuhause' && o.lat !== null && o.lng !== null ? `${o.lng},${o.lat}` : '')
  const ziele = [...new Set(amTag(termine, heute).filter((t) => t.von).map((t) => zielVon(ortVon(t, orte))).filter(Boolean))]
  const praxisZiel = mitMail(ort) ? [zielVon(ort)].filter(Boolean) : []
  const wege = useWege(wegOk, ab, [...new Set([...(imTag ? ziele : []), ...praxisZiel])], praxisZiel, setMeldung)
  const wegeErlauben = () => { if (frageWeg()) setWegOk(true) }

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
    const gross = () => setBreite(window.innerWidth)
    gross()
    if (window.innerWidth <= 640) setMenue(false) // am Handy zählt zuerst die Karte
    window.addEventListener('resize', gross)
    return () => window.removeEventListener('resize', gross)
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
    setHandy((h) => h && mitMail(orte.find((o) => o.id === id)))
  }, [orte])

  // Erster Tipp räumt auf, der nächste holt alles zurück. Ein offener Infokasten geht zuerst zu.
  function tippKarte() {
    if (!handyBreit) return
    if (!(frei && ortId)) setFrei(!frei)
    setMenue(false)
    setOrtId(null)
    setRoute(null)
    setStrecke(null)
  }

  const ersetze = (o: JobOrt) =>
    setDaten((d) => ({ ...d, orte: [...d.orte.filter((x) => x.id !== o.id), o].sort((a, b) => a.name.localeCompare(b.name, 'de')) }))

  function schliesse() {
    setHandy(false)
    setImportOffen(false)
    setEntwurf(null)
    setTermin(null)
    setBewerbung(false)
  }
  function bearbeite(e: Entwurf, mail: JobMail | null = null) {
    schliesse()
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

  async function routeUmschalten(art: Art) {
    if (route?.art === art) return setRoute(null)
    if (!ab) {
      setMeldung('Trag zuerst dein Zuhause ein')
      return bearbeite(zuhause ?? { typ: 'zuhause', name: 'Zuhause' })
    }
    const ziel = zielVon(ort)
    if (!ziel) return setMeldung('Dieser Ort hat noch keinen Punkt auf der Karte')
    if (!frageWeg()) return
    setWegOk(true)
    try {
      setRoute(await holeRoute(art, ab, ziel))
    } catch (err) {
      console.error('[route]', err)
      setMeldung('Route gerade nicht verfügbar')
    }
  }

  // Sammel-Recherche: eine Praxis nach der anderen, füllt nur leere Felder und speichert mit Quelle.
  const ohneInfos = praxen.filter((p) => !p.recherchiert_am && !p.leistungen)
  async function rechercheAlle() {
    const n = ohneInfos.length
    const euro = (cent: number) => ((n * cent) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    if (!window.confirm(`Claude sucht zu ${n} Praxen Leistungen, Öffnungszeiten und Kontaktdaten. Das kostet etwa ${euro(4)} bis ${euro(7)} € und dauert rund ${Math.ceil(n / 6)} Minuten. Lass die Seite so lange offen. Starten?`)) return
    sammelStopp.current = false
    let fehler = 0
    let fertig = 0
    for (const p of ohneInfos) {
      if (sammelStopp.current) break
      setSammel({ fertig, von: n })
      const r = await api<JobRecherche>('/api/jobs/recherche', 'POST', { name: p.name, adresse: p.adresse, website: p.website, lat: p.lat, lng: p.lng })
      if (r.ok) {
        const { quelle: seite, ...felder } = r.daten
        const neu = Object.fromEntries(Object.entries(felder).filter(([key, wert]) => wert && !p[key as keyof typeof felder]?.trim()))
        const s = await api<JobOrt>(`/api/jobs/${p.id}`, 'PATCH', { ...neu, quelle: seite, recherchiert_am: new Date().toISOString() })
        if (s.ok) ersetze(s.daten)
        else fehler++
      } else fehler++
      fertig++
      // Geht am Anfang alles schief, liegt es nicht an der Praxis.
      if (fehler === 3 && fertig === 3) break
    }
    setSammel(null)
    setMeldung(`${fertig - fehler} Praxen recherchiert${fehler ? `, ${fehler} ohne Erfolg` : ''}`)
  }

  function oeffneTermin(e: TerminEntwurf) {
    schliesse()
    setTermin(e)
  }

  const fensterOffen = !!entwurf || importOffen || !!termin || bewerbung
  const infoOffen = mitMail(ort) && !handy && !fensterOffen && !setzen
  const kannMail = mitMail(ort) || !!thread
  const tasten: { k: string; text: string; aus?: boolean; tun: () => void }[] = [
    { k: 'E', text: 'Nachrichten', aus: !kannMail, tun: () => setHandy(true) },
    { k: 'B', text: 'Infos bearbeiten', aus: !ort, tun: () => ort && bearbeite(ort) },
    { k: 'R', text: route ? 'Route entfernen' : 'Route setzen', aus: !ort || ort.typ === 'zuhause', tun: () => void routeUmschalten(route?.art ?? 'car') },
    { k: 'T', text: 'Neuer Termin', aus: !woche?.schreibbar, tun: () => oeffneTermin(neuerTermin(heute, ort)) },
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
  const terminZeile = (t: Termin, am: string) => {
    const o = ortVon(t, orte)
    const ziel = zielVon(o)
    const min = ab && ziel && t.von && t.tag === am && am === heute ? wege[wegKey('car', ab, ziel)]?.minuten : undefined
    const klick = () => {
      if (o) waehle(o.id)
      if (t.aenderbar && woche?.schreibbar) oeffneTermin(ausTermin(t, o))
      else if (!o) setMeldung(t.quelle === 'google' ? 'Dieser Termin lässt sich hier nur ansehen' : `Kommt aus ${t.quelle === 'garmin' ? 'Garmin' : 'deinem Trainingsplan'} und wird dort geändert`)
    }
    return (
      <button key={t.id} type="button" className={`g-zeile g-termin${o && o.id === ortId ? ' an' : ''}`} onClick={klick}>
        <time>{t.von === null ? 'ganztags' : t.tag === am ? t.von : 'läuft'}</time>
        {t.wichtig && <span className="g-punkt" title="Wichtig" />}
        <span className="name">
          {t.titel}
          {(o ?? t.ort) && <small>{o?.name ?? t.ort}</small>}
          {min !== undefined && t.von && <small className="g-weg">Losfahren {zeitMinus(t.von, min)}, {min} min mit dem Auto</small>}
        </span>
        {o && <Kachel a={aussehen(o)} />}
      </button>
    )
  }
  const leer = (text: string) => <p className="g-matt">{text}</p>
  const aktiv = KATEGORIEN.find((k) => k.id === kat) ?? KATEGORIEN[0]

  return (
    <div className={`gta g-voll${menue ? ' mit-menue' : ''}${frei ? ' g-frei' : ''}`}>
      <JobKarte
        orte={kartenOrte} sport={sportKarte} wahlId={ortId} neuIds={neuIds} termine={jeOrt} nurTermine={imTag || imHobby} dreiD={dreiD} route={route} setzen={setzen} zentrieren={zentrieren} rahmen={rahmen}
        randOben={!handyBreit ? 66 : mitEbenen ? 60 : 0}
        randLinks={!handyBreit && menue ? 350 : 0}
        randUnten={!handyBreit ? 0 : menue ? 400 : 150}
        randRechts={breite > 1000 && (handy || fensterOffen || infoOffen) ? 470 : 0}
        onWahl={(id) => (id === ortId && !mitMail(ort) ? (setOrtId(null), setRoute(null)) : waehle(id))}
        onSetzen={(p) => { setEntwurf((e) => e && { ...e, ...p }); setSetzen(false) }}
        onLeer={tippKarte}
        gym={gym}
      />

      <Kopf />
      {mitEbenen && !frei && !handy && !fensterOffen && !infoOffen && !setzen && (
        <div className="g-ebenen" role="group" aria-label="Auf der Karte zeigen">
          {EBENEN.map((e) => (
            <button key={e.id} type="button" aria-pressed={!ausgeblendet.includes(e.id)} style={{ '--f': e.farbe } as React.CSSProperties} onClick={() => schalte(e.id)}>
              <span><Icon name={e.icon} /></span>{e.titel}
            </button>
          ))}
        </div>
      )}
      {!frei && !handy && !fensterOffen && !infoOffen && (
        <div className="g-stand"><div>$ {jobs}</div><small>{jobs === 1 ? 'Möglicher Job' : 'Mögliche Jobs'}</small></div>
      )}

      <section className={`g-index${menue ? '' : ' zu'}`}>
        <button type="button" className="g-griff" aria-expanded={menue} onClick={() => { setFrei(false); setMenue((m) => !m) }}>
          {aktiv.titel}{imTag && woche && <small>{termine.length === 1 ? '1 Termin' : `${termine.length} Termine`}</small>}<i aria-hidden="true">{menue ? '×' : '+'}</i>
        </button>
        <div className="g-rail">
          {KATEGORIEN.map((k) => (
            <button
              key={k.id} type="button" title={k.titel} aria-label={k.titel} aria-pressed={k.id === kat}
              className={(k.id === 'praxen' && neuIds.size) || (k.id === 'post' && postNeu) ? 'neu' : ''}
              style={{ '--f': k.farbe } as React.CSSProperties}
              onClick={() => { setKat(k.id); setFrei(false); setMenue(true); setStrecke(null) }}
            >
              <span><Icon name={k.icon} /></span>
            </button>
          ))}
        </div>
        {menue && (
          <div className="g-innen">
            <h1>{aktiv.titel}</h1>
            {kat === 'woche' && (
              <>
                <div className="g-reihe"><button type="button" className="g-knopf pink" disabled={!woche?.schreibbar} onClick={() => oeffneTermin(neuerTermin(heute))}>Neuer Termin</button></div>
                {wocheFehler
                  ? <div className="g-reihe"><p className="g-fehler" role="alert">{wocheFehler}</p><button type="button" className="g-knopf" onClick={() => void ladeWoche()}>Nochmal</button></div>
                  : !woche ? leer('Termine werden geladen…') : !termine.length ? leer('In den nächsten zwei Wochen ist nichts geplant.')
                    : tage.map((d) => ({ d, liste: amTag(termine, d) })).filter((x) => x.liste.length).map(({ d, liste }) => <div key={d}><h2>{d === heute ? 'Heute' : langerTag(d)}</h2>{liste.map((t) => terminZeile(t, d))}</div>)}
                {!zuhause && termine.some((t) => !ortVon(t, orte)) && <p className="g-matt klein">Termine ohne Ort erscheinen auf der Karte, sobald dein Zuhause eingetragen ist.</p>}
                {ziele.length > 0 && !ab && <button type="button" className="g-knopf" onClick={() => bearbeite(zuhause ?? { typ: 'zuhause', name: 'Zuhause' })}>Zuhause eintragen für Wegzeiten</button>}
                {ziele.length > 0 && ab && !wegOk && <button type="button" className="g-knopf" onClick={wegeErlauben}>Fahrzeiten anzeigen</button>}
                {woche?.hinweis && <p className="g-matt klein">{woche.hinweis}</p>}
                <Tagesquests onMeldung={setMeldung} />
                <LetzteWoche ab={vorWoche} strecken={wochenStrecken} wahl={strecke} onWahl={(id) => { setStrecke(id); if (id !== null) setOrtId(null) }} />
                <Erholung />
              </>
            )}
            {kat === 'quests' && (
              <Quests orte={orte} onOrt={waehle} onMeldung={setMeldung} onErfuellt={(titel) => setBanner({ text: 'Mission erfüllt', farbe: '#f3c14b', unten: titel })} />
            )}
            {kat === 'praxen' && (
              <>
                <div className="g-reihe">
                  <button type="button" className="g-knopf pink" onClick={() => bearbeite({ typ: 'praxis', status: 'Offen' })}>Neue Praxis</button>
                  <button type="button" className="g-knopf" onClick={() => { schliesse(); setImportOffen(true) }}>Google Maps Import</button>
                  <button type="button" className="g-knopf" onClick={() => { schliesse(); setBewerbung(true) }}>Bewerbung an mehrere</button>
                  {sammel
                    ? <button type="button" className="g-knopf" onClick={() => { sammelStopp.current = true }}>Recherche {sammel.fertig} von {sammel.von}, anhalten</button>
                    : ohneInfos.length > 0 && <button type="button" className="g-knopf" onClick={() => void rechercheAlle()}>Infos für {ohneInfos.length} Praxen holen</button>}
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
            {kat === 'ich' && (
              <>
                {zuhause ? zeile(zuhause) : <button type="button" className="g-knopf pink" onClick={() => bearbeite({ typ: 'zuhause', name: 'Zuhause' })}>Zuhause eintragen</button>}
                {orte.filter((o) => o.typ === 'freund').map(zeile)}
                {orte.filter((o) => o.typ === 'ort').map(zeile)}
                {orte.filter((o) => o.typ === 'markt').map(zeile)}
                <div className="g-reihe">
                  <button type="button" className="g-knopf" onClick={() => bearbeite({ typ: 'ort' })}>Ort hinzufügen</button>
                  <button type="button" className="g-knopf" onClick={() => bearbeite({ typ: 'freund' })}>Freund hinzufügen</button>
                </div>
              </>
            )}
            {imHobby && <HobbyListe daten={hobbys} orte={orte} onOrt={waehle} />}
            {kat === 'sport' && (
              <>
                <Sport
                  strecken={strecken} zeitraum={zeitraum} wahl={strecke} onZeitraum={setZeitraum} onMeldung={setMeldung}
                  onWahl={(id) => { setStrecke(id); if (id !== null) setOrtId(null) }}
                  onNeu={(text, unten) => setBanner({ text, farbe: '#f3c14b', unten })}
                />
                <h2>Studios</h2>
                {orte.filter((o) => o.typ === 'fitx').map(zeile)}
                <div className="g-reihe"><button type="button" className="g-knopf" onClick={() => bearbeite({ typ: 'fitx', name: 'FitX ' })}>FitX hinzufügen</button></div>
              </>
            )}
            {(kat === 'praxen' || kat === 'angebote' || kat === 'post') && <div className="g-post">
              {gmail ? (
                <>
                  <p>{gmail.email}<br /><small>{gmail.fehler ?? (gmail.letzter_sync ? `Abgerufen ${new Date(gmail.letzter_sync).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Noch nicht abgerufen')}</small></p>
                  {gmail.fehler && <code>node scripts/gmail-login.mjs</code>}
                  <button type="button" className="g-knopf" disabled={holt} onClick={() => void abrufen(true)}>{holt ? 'Wird abgerufen…' : 'Mails abrufen'}</button>
                </>
              ) : (
                <><p>Gmail ist noch nicht verbunden. Starte im Projektordner:</p><code>node scripts/gmail-login.mjs</code></>
              )}
            </div>}
          </div>
        )}
      </section>

      {!frei && !handy && !fensterOffen && !infoOffen && (
        <div className="g-tasten">
          {tasten.map((t) => <button key={t.k} type="button" className={/[ETVX]/.test(t.k) ? 'nur-gross' : undefined} disabled={t.aus} onClick={t.tun}>{t.text}<kbd>{t.k}</kbd></button>)}
        </div>
      )}

      {handy && kannMail && (
        <MailHandy
          key={thread ?? ortId}
          praxis={thread ? null : ort} mails={verlauf} praxen={praxen} gmail={gmail} vorlage={!thread && ort?.typ === 'minijob' ? daten.vorlageMinijob : vorlage} unterlagen={unterlagen}
          onStatus={status} onBearbeiten={() => ort && bearbeite(ort)} onNeuLaden={laden} onZu={() => setHandy(false)}
          onAnlegen={(m) => {
            const a = leseAnfrage(m)
            if (a) return bearbeite({ typ: 'praxis', status: 'Pending', name: a.name, email: a.email, telefon: a.telefon, website: a.website, ansprechpartner: a.ansprechpartner }, m)
            bearbeite({ typ: 'praxis', status: m.richtung === 'ein' ? 'Pending' : 'Beworben', name: m.richtung === 'ein' ? m.von_name ?? '' : '', email: m.richtung === 'ein' ? m.von_email : m.an_email?.split(', ')[0] ?? null }, m)
          }}
        />
      )}
      {infoOffen && ort && (
        <PraxisInfo
          praxis={ort} termine={termine.filter((t) => ortVon(t, orte)?.id === ort.id).map((t) => mitDatum(t, heute))} mails={verlauf.length} route={route}
          wege={{ car: wege[wegKey('car', ab, zielVon(ort))], bike: wege[wegKey('bike', ab, zielVon(ort))] }}
          hatZuhause={!!ab} wegOk={wegOk} onWegErlauben={wegeErlauben} onZuhause={() => bearbeite(zuhause ?? { typ: 'zuhause', name: 'Zuhause' })}
          onRoute={(art) => void routeUmschalten(art)} onStatus={status} onMail={() => setHandy(true)} onBearbeiten={() => bearbeite(ort)}
          onZu={() => { setOrtId(null); setRoute(null) }}
        />
      )}
      {bewerbung && (
        <BewerbungFenster
          praxen={praxen} gmail={gmail} vorlage={vorlage} unterlagen={unterlagen}
          onVorlage={setVorlage} onBearbeiten={bearbeite} onNeuLaden={laden} onZu={() => setBewerbung(false)}
        />
      )}
      {termin && !entwurf && (
        <TerminFenster
          key={termin.id ?? 'neu'} entwurf={termin} orte={orte} onAendern={setTermin}
          onNeuerOrt={() => setEntwurf({ typ: 'ort' })}
          onZu={() => setTermin(null)}
          onFertig={(text, am) => {
            setTermin(null)
            const drin = am !== null && tage.includes(am)
            if (drin) setKat('woche')
            setMeldung(am === null || drin ? text : `${text}. Er liegt nicht in den nächsten zwei Wochen.`)
            void ladeWoche()
          }}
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
            setTermin((t) => t && { ...t, ortId: o.id, ort: o.adresse ? `${o.name}, ${o.adresse}` : o.name })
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
