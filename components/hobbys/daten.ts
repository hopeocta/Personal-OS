import { useCallback, useEffect, useState } from 'react'
import { api } from '@/components/jobsuche/daten'
import type { Hobby, HobbyProjekt } from '@/lib/types'

/** Je Phase: Name und ein Vorschlag für den nächsten Schritt, klein genug für einen Abend. */
export const HOBBYS: Record<Hobby, { name: string; farbe: string; phasen: [string, string][] }> = {
  musik: {
    name: 'Musik', farbe: '#f27ba5',
    phasen: [
      ['Idee', 'Idee in einem Satz aufschreiben und einen Referenztrack verlinken'],
      ['Beat und Text', 'Loop mit 8 Takten bauen und die Hook grob drübersprechen'],
      ['Aufnahme', 'Strophe 1 aufnehmen, drei Takes reichen'],
      ['Mix', 'Lautstärken einstellen, mit der Referenz vergleichen, exportieren'],
      ['Fertig', ''],
    ],
  },
  foto: {
    name: 'Foto', farbe: '#f7a56b',
    phasen: [
      ['Idee', 'Thema festlegen und einen Ort aussuchen'],
      ['Geplant', 'Tag und Licht festlegen, Akku laden, fünf Motive notieren'],
      ['Fotografiert', 'In Lightroom importieren und die besten 20 markieren'],
      ['Bearbeitung', 'Einen Look wählen und auf alle übertragen, dann Album exportieren'],
      ['Fertig', ''],
    ],
  },
  sonstiges: {
    name: 'Anderes', farbe: '#b7c0fb',
    phasen: [
      ['Idee', 'Aufschreiben, woran du merkst, dass es fertig ist'],
      ['Begonnen', 'Den ersten kleinen Teil machen'],
      ['Mittendrin', 'Den nächsten Teil fertig machen'],
      ['Feinschliff', 'Letzte Kleinigkeiten erledigen und abschließen'],
      ['Fertig', ''],
    ],
  },
}
export const FERTIG = 4
/** Ab hier weist die Seite darauf hin, erst etwas abzuschließen. Gesperrt wird nichts. */
export const MAX_OFFEN = 3

export const offen = (p: HobbyProjekt) => p.phase < FERTIG && !p.geparkt
export const vorschlag = (hobby: Hobby, phase: number) => HOBBYS[hobby].phasen[phase]?.[1] ?? ''

/** Montag der laufenden Woche als JJJJ-MM-TT, lokale Zeit. */
export function montag(): string {
  const d = new Date()
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.toLocaleDateString('en-CA')
}

export function useProjekte(an = true) {
  const [projekte, setProjekte] = useState<HobbyProjekt[] | null>(null)
  const [fehler, setFehler] = useState('')
  const laden = useCallback(async () => {
    const r = await api<HobbyProjekt[]>('/api/hobbys')
    if (r.ok) setProjekte(r.daten)
    setFehler(r.ok ? '' : r.fehler)
  }, [])
  useEffect(() => {
    if (!an) return
    const id = setTimeout(() => void laden())
    return () => clearTimeout(id)
  }, [an, laden])
  return { projekte, setProjekte, fehler, laden }
}
