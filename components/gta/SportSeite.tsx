'use client'

import { useEffect, useMemo, useState } from 'react'
import { JobKarte } from '@/components/jobsuche/JobKarte'
import { Aktivitaeten, Erfolge, GarminAbruf, Geplant, LevelListe, StreckenWahl, Wochenquests } from '@/components/jobsuche/Sport'
import { abTag, useSport, useStrecken, type SportKarte, type Zeitraum } from '@/components/jobsuche/sportDaten'
import type { OrtTermine } from '@/components/jobsuche/woche'
import type { JobOrt } from '@/lib/types'
import { Kraft } from './Kraft'
import { Seite } from './Rahmen'
import { RadForm } from './Verlauf'

const KEINE_IDS = new Set<string>()
const KEINE_TERMINE = new Map<string, OrtTermine>()
const Kasten = ({ farbe, className = '', children }: { farbe: string; className?: string; children: React.ReactNode }) => (
  <section className={`g-kasten ${className}`} style={{ '--f': farbe } as React.CSSProperties}>{children}</section>
)

export function SportSeite({ orte }: { orte: JobOrt[] }) {
  const { sport, fehler, laden } = useSport(true)
  const strecken = useStrecken(true)
  const [zeitraum, setZeitraum] = useState<Zeitraum>('jahr')
  const [wahl, setWahl] = useState<number | null>(null)
  const [ort, setOrt] = useState<string | null>(null)
  const [meldung, setMeldung] = useState('')
  useEffect(() => {
    if (!meldung) return
    const id = setTimeout(() => setMeldung(''), 6000)
    return () => clearTimeout(id)
  }, [meldung])
  const { geo } = strecken
  const karte = useMemo<SportKarte>(() => geo && { linien: geo.linien, gebiet: geo.gebiet, ab: abTag(zeitraum), wahl }, [geo, zeitraum, wahl])

  return (
    <Seite titel="Sport" unter="sport" text="Level, Wochenquests und alle Wege, die du mit der Uhr aufgezeichnet hast.">
      <div className="g-reihe" style={{ marginBottom: 14 }}>
        <GarminAbruf strecken={strecken} onMeldung={setMeldung} onFertig={laden} />
        {fehler && <><p className="g-fehler" role="alert">{fehler}</p><button type="button" className="g-knopf" onClick={() => void laden()}>Nochmal</button></>}
        {!sport && !fehler && <p className="g-matt">Sportdaten werden geladen…</p>}
      </div>
      <div className="g-raster">
        <div className="g-kartenfeld b8">
          <JobKarte
            orte={orte} sport={karte} wahlId={ort} neuIds={KEINE_IDS} termine={KEINE_TERMINE} nurTermine={false} dreiD={false} route={null} setzen={false} zentrieren={0}
            randOben={0} randLinks={0} randRechts={0} randUnten={0} onWahl={(id) => setOrt((o) => (o === id ? null : id))} onSetzen={() => undefined} onLeer={() => undefined}
          />
        </div>
        <div className="g-stapel">
          {sport && <Kasten farbe="#f3c14b"><Wochenquests daten={sport} /></Kasten>}
          <Kasten farbe="#ffd45e"><StreckenWahl strecken={strecken} zeitraum={zeitraum} onZeitraum={(z) => { setWahl(null); setZeitraum(z) }} /></Kasten>
        </div>
        {sport && (
          <>
            <div className="g-stapel">
              <Kasten farbe="#8be3a0"><Kraft /></Kasten>
              <Kasten farbe="#3fe0c5"><LevelListe daten={sport} /></Kasten>
            </div>
            <div className="g-stapel">
              <Kasten farbe="#f7a56b"><RadForm rad={sport.rad} /></Kasten>
              <Kasten farbe="#f7a56b"><Aktivitaeten titel="Zuletzt" leer="Noch keine Aktivitäten von Garmin." liste={sport.letzte} strecken={strecken} wahl={wahl} onWahl={(id) => { setWahl(id); if (id !== null) window.scrollTo({ top: 0, behavior: 'smooth' }) }} /></Kasten>
              <Kasten farbe="#b7c0fb"><Geplant daten={sport} /></Kasten>
            </div>
            <Kasten farbe="#f27ba5"><Erfolge daten={sport} offen={6} /></Kasten>
          </>
        )}
      </div>
      {meldung && <div className="g-meldung" role="status">{meldung}</div>}
    </Seite>
  )
}
