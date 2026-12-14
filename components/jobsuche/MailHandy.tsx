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
  const an = praxis?.email ?? eingang?.von_email ?? letzte?.an_email?.split(', ')[0] ?? ''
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
          <h3>{praxis?.name ?? eingang?.von_name ?? (an || 'Unbekannt')}</h3>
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
