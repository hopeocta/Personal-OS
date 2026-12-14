import type { Termin } from '@/lib/types'
import { amTag, langerTag, wochentag } from './woche'

/** Die nächsten sieben Tage als Leiste. Klick auf einen Tag zeigt dessen Orte auf der Karte. */
export function WochenLeiste({ tage, termine, tag, laedt, onTag }: {
  tage: string[]
  termine: Termin[]
  tag: string | null
  laedt: boolean
  onTag: (tag: string) => void
}) {
  return (
    <nav className="g-woche" aria-label="Nächste sieben Tage" aria-busy={laedt}>
      {tage.map((t, i) => {
        const liste = amTag(termine, t)
        return (
          <button key={t} type="button" aria-pressed={t === tag} aria-label={`${langerTag(t)}, ${liste.length} Termine`} onClick={() => onTag(t)}>
            <b>{i === 0 ? 'Heute' : wochentag(t)} <i>{Number(t.slice(8))}</i></b>
            <span className="g-woche-liste">
              {liste.slice(0, liste.length > 3 ? 2 : 3).map((x) => (
                <small key={x.id} className={x.wichtig ? 'wichtig' : ''}>{x.von && x.tag === t && <em>{x.von}</em>} {x.titel}</small>
              ))}
              {liste.length > 3 && <small>+{liste.length - 2} weitere</small>}
              {laedt && !liste.length && <small>lädt…</small>}
            </span>
            {liste.length > 0 && <span className={`g-woche-zahl${liste.some((x) => x.wichtig) ? ' wichtig' : ''}`}>{liste.length}</span>}
          </button>
        )
      })}
    </nav>
  )
}
