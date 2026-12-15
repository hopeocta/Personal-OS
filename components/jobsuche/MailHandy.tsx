'use client'

import { useEffect, useRef, useState } from 'react'
import type { GmailStatus, JobMail, JobOrt, JobStatus, JobVorlage, Unterlage } from '@/lib/types'
import { aussehen, BRIEF, Kachel } from './icons'
import { STATUS, api } from './daten'
import { Unterlagen } from './Unterlagen'

const zeit = (iso: string) => new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

function alsBase64(datei: File): Promise<string> {
  return new Promise((ok, fehler) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).split(',')[1] ?? '')
    r.onerror = () => fehler(r.error)
    r.readAsDataURL(datei)
  })
}

export function MailHandy({ praxis, mails, praxen, gmail, vorlage, unterlagen, onStatus, onBearbeiten, onAnlegen, onNeuLaden, onZu }: {
  praxis: JobOrt | null
  mails: JobMail[]
  praxen: JobOrt[]
  gmail: GmailStatus
  vorlage: JobVorlage
  unterlagen: Unterlage[] | null
  onStatus: (s: JobStatus) => void
  onBearbeiten: () => void
  onAnlegen: (m: JobMail) => void
  onNeuLaden: () => Promise<void>
  onZu: () => void
}) {
  const eingang = mails.filter((m) => m.richtung === 'ein').at(-1)
  const letzte = mails.at(-1)
  // Minijob-Anfragen schreibt Christoph selbst, deshalb ohne Vorlage und ohne vorgewählte Anhänge.
  const leer = praxis?.typ === 'minijob'
  const an = praxis?.email ?? eingang?.von_email ?? letzte?.an_email?.split(', ')[0] ?? ''
  // Kam die letzte Nachricht nicht von der Praxis selbst (z. B. Weiterleitung einer BLZK-Anzeige), ist die Bewerbung an die Praxis-Adresse vorbereitet statt einer Antwort.
  const domain = (a?: string | null) => a?.split('@')[1]?.toLowerCase() ?? ''
  const vonDritten = letzte?.richtung === 'ein' && !!praxis?.email && domain(letzte.von_email) !== domain(praxis.email)
  const [neu, setNeu] = useState(vonDritten)
  const antwort = !!letzte && !neu
  const [betreff, setBetreff] = useState(
    antwort ? `Re: ${(letzte?.betreff ?? '').replace(/^(re|aw):\s*/i, '')}` : leer ? '' : vorlage.betreff,
  )
  const [text, setText] = useState(antwort || leer ? '' : vorlage.text)
  // Beim ersten Kontakt sind alle Unterlagen angehakt, bei Antworten keine.
  const [hinterlegt, setHinterlegt] = useState(() => (antwort || leer ? [] : (unterlagen ?? []).map((u) => u.name)))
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
    const r = await api('/api/jobs/mail', 'POST', { an, betreff, text, anhaenge, unterlagen: hinterlegt, praxis_id: praxis?.id ?? null, antwort_auf: neu ? null : letzte?.id ?? null })
    if (!r.ok) { setLaedt(false); return setFehler(r.fehler) }
    setText('')
    setDateien([])
    setHinterlegt([])
    setNeu(false)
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
          {letzte && praxis?.email && (
            <button type="button" className="g-anhang" onClick={() => {
              const wird = !neu
              setNeu(wird)
              setBetreff(wird ? (leer ? '' : vorlage.betreff) : `Re: ${(letzte.betreff ?? '').replace(/^(re|aw):\s*/i, '')}`)
              setText(wird && !leer ? vorlage.text : '')
              setHinterlegt(wird && !leer ? (unterlagen ?? []).map((u) => u.name) : [])
            }}>
              {neu ? 'Stattdessen als Antwort schreiben' : `Neue Bewerbung an ${praxis.email} schreiben`}
            </button>
          )}
          <input aria-label="Betreff" value={betreff} onChange={(e) => setBetreff(e.target.value)} required />
          <textarea aria-label="Nachricht" className={letzte && !neu ? '' : 'lang'} placeholder="E-Mail schreiben" value={text} onChange={(e) => setText(e.target.value)} required />
          <Unterlagen liste={unterlagen} gewaehlt={hinterlegt} onGewaehlt={setHinterlegt} onNeuLaden={onNeuLaden} />
          <label className="g-anhang">
            {dateien.length ? dateien.map((d) => d.name).join(', ') : 'Andere Datei anhängen'}
            <input type="file" multiple onChange={(e) => setDateien([...(e.target.files ?? [])])} />
          </label>
          {fehler && <p className="g-fehler" role="alert">{fehler}</p>}
          <button className="g-senden" disabled={laedt}>{laedt ? 'Wird gesendet…' : letzte && !neu ? 'Antwort senden' : 'Bewerbung senden'}</button>
        </form>
      )}
    </aside>
  )
}
