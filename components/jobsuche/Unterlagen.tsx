'use client'

import { useState } from 'react'
import type { Unterlage } from '@/lib/types'
import { api } from './daten'

const groesse = (b: number) => (b >= 1e6 ? `${(b / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB` : `${Math.ceil(b / 1000)} KB`)

/** Hinterlegte Unterlagen ankreuzen, mit `verwalten` auch hochladen und löschen. */
export function Unterlagen({ liste, gewaehlt, verwalten = false, onGewaehlt, onNeuLaden }: {
  liste: Unterlage[] | null
  gewaehlt: string[]
  verwalten?: boolean
  onGewaehlt: (namen: string[]) => void
  onNeuLaden: () => Promise<void>
}) {
  const [laedt, setLaedt] = useState('')
  const [fehler, setFehler] = useState('')
  const [sicher, setSicher] = useState('')

  async function hochladen(dateien: File[]) {
    setFehler('')
    const neu: string[] = []
    for (const d of dateien) {
      const name = d.name.normalize('NFC').trim()
      setLaedt(`${name} wird hochgeladen…`)
      const r = await api<{ url: string }>('/api/jobs/unterlagen', 'POST', { name, groesse: d.size })
      if (!r.ok) { setFehler(`${name}: ${r.fehler}`); continue }
      const ok = await fetch(r.daten.url, { method: 'PUT', body: d, headers: { 'Content-Type': d.type || 'application/octet-stream', 'x-upsert': 'true' } })
        .then((a) => a.ok, (err) => { console.error('[unterlagen]', err); return false })
      if (ok) neu.push(name)
      else setFehler(`${name} konnte nicht hochgeladen werden`)
    }
    await onNeuLaden()
    setLaedt('')
    if (neu.length) onGewaehlt([...new Set([...gewaehlt, ...neu])])
  }

  async function loeschen(name: string) {
    if (sicher !== name) return setSicher(name)
    setSicher('')
    const r = await api('/api/jobs/unterlagen', 'DELETE', { name })
    if (!r.ok) return setFehler(r.fehler)
    onGewaehlt(gewaehlt.filter((n) => n !== name))
    await onNeuLaden()
  }

  return (
    <div className="g-unterlagen">
      {liste === null && <p className="g-fehler" role="alert">Deine Unterlagen konnten nicht geladen werden.</p>}
      {liste?.map((u) => (
        <div key={u.name}>
          <label className="g-haken">
            <input type="checkbox" checked={gewaehlt.includes(u.name)} onChange={(e) => onGewaehlt(e.target.checked ? [...gewaehlt, u.name] : gewaehlt.filter((n) => n !== u.name))} />
            <span>{u.name} <small>{groesse(u.groesse)}</small></span>
          </label>
          {verwalten && <button type="button" className="g-link" onClick={() => void loeschen(u.name)}>{sicher === u.name ? 'Wirklich löschen' : 'Löschen'}</button>}
        </div>
      ))}
      {verwalten && (
        <label className="g-anhang dunkel">
          {laedt || (liste?.length ? 'Weitere Datei hinterlegen' : 'Lebenslauf, Approbation, Zeugnis hinterlegen')}
          <input type="file" multiple accept=".pdf,.docx,.jpg,.jpeg,.png" disabled={laedt !== ''} onChange={(e) => { const d = [...(e.target.files ?? [])]; e.target.value = ''; void hochladen(d) }} />
        </label>
      )}
      {fehler && <p className="g-fehler" role="alert">{fehler}</p>}
    </div>
  )
}
