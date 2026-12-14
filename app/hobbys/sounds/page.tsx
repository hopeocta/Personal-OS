'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { Seite } from '@/components/gta/Rahmen'
import type { SoundLibrary } from '@/lib/types'

// ─── Constants ────────────────────────────────────────────────────────────────

const SOUND_CATEGORIES = ['drums', 'bass', 'synth', 'vocals', 'fx', 'loop', 'oneshot', 'sample'] as const
type SoundCat = (typeof SOUND_CATEGORIES)[number] | 'alle'

// ─── Shared styles ────────────────────────────────────────────────────────────

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--line)',
  border: '1px solid var(--line-strong)',
  borderRadius: 0,
  padding: '0.45rem 0.6rem',
  color: 'var(--ink-0)',
  fontFamily: 'var(--font-mono)',
  fontSize: '0.8rem',
  outline: 'none',
  boxSizing: 'border-box',
}

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: '0.62rem',
  color: 'var(--ink-3)',
  letterSpacing: '0.06em',
  marginBottom: '0.3rem',
  display: 'block',
}

const btnPrimary: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: '0.72rem',
  letterSpacing: '0.06em',
  padding: '0.5rem 1rem',
  borderRadius: 0,
  border: 'none',
  cursor: 'pointer',
  background: 'var(--accent)',
  color: 'var(--paper)',
}

const btnGhost: React.CSSProperties = {
  ...btnPrimary,
  background: 'var(--line)',
  color: 'var(--ink-1)',
}

const btnDanger: React.CSSProperties = {
  ...btnPrimary,
  background: 'rgba(239,106,106,.22)',
  color: 'var(--danger)',
}

// ─── Draft types ──────────────────────────────────────────────────────────────

type SoundDraft = {
  name: string
  category: string
  tags: string
  bpm: string
  musical_key: string
  file_path: string
  notes: string
}

function emptySound(): SoundDraft {
  return { name: '', category: 'drums', tags: '', bpm: '', musical_key: '', file_path: '', notes: '' }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SoundsPage() {
  // ── Sounds ──
  const [sounds, setSounds] = useState<SoundLibrary[]>([])
  const [soundsLoading, setSoundsLoading] = useState(true)
  const [soundCat, setSoundCat] = useState<SoundCat>('alle')
  const [soundSearch, setSoundSearch] = useState('')
  const [bpmMin, setBpmMin] = useState('')
  const [bpmMax, setBpmMax] = useState('')
  const [displayLimit, setDisplayLimit] = useState(200)
  const [showAddSound, setShowAddSound] = useState(false)
  const [soundDraft, setSoundDraft] = useState<SoundDraft>(emptySound())
  const [addingSingle, setAddingSingle] = useState(false)
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkText, setBulkText] = useState('')
  const [bulkLoading, setBulkLoading] = useState(false)
  const [bulkResult, setBulkResult] = useState<{ imported: number } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [isPaused, setIsPaused] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null)

  // ── Library scan ──
  type ScanResult = {
    library_path: string
    total_found: number
    already_imported: number
    new_files: number
    will_import: number
    limit: number
  }
  const [showScanModal, setShowScanModal] = useState(false)
  const [scanLoading, setScanLoading] = useState(false)
  const [cleanupLoading, setCleanupLoading] = useState(false)
  const [cleanupResult, setCleanupResult] = useState<{ deleted: number } | null>(null)
  const [scanResult, setScanResult] = useState<ScanResult | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)
  const [scanImporting, setScanImporting] = useState(false)
  const [scanImportResult, setScanImportResult] = useState<{ imported: number; remaining: number } | null>(null)

  // ── Fetchers ──

  const loadSounds = useCallback(async () => {
    setSoundsLoading(true)
    try {
      const res = await fetch('/api/musik/sounds')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSounds(data)
    } catch (err) {
      console.error('[musik] load sounds:', err)
    } finally {
      setSoundsLoading(false)
    }
  }, [])

  useEffect(() => { void loadSounds() }, [loadSounds])

  // ── Sound handlers ──

  async function addSound(e: React.FormEvent) {
    e.preventDefault()
    if (!soundDraft.name.trim()) return
    setAddingSingle(true)
    try {
      const res = await fetch('/api/musik/sounds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: soundDraft.name.trim(),
          category: soundDraft.category,
          tags: soundDraft.tags,
          bpm: soundDraft.bpm ? Number(soundDraft.bpm) : null,
          musical_key: soundDraft.musical_key.trim() || null,
          file_path: soundDraft.file_path.trim() || null,
          notes: soundDraft.notes.trim() || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSounds((prev) => [data, ...prev])
      setSoundDraft(emptySound())
      setShowAddSound(false)
    } catch (err) {
      console.error('[musik] add sound:', err)
    } finally {
      setAddingSingle(false)
    }
  }

  async function deleteSound(id: string) {
    if (!confirm('Sound löschen?')) return
    try {
      const res = await fetch(`/api/musik/sounds/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error((await res.json()).error)
      setSounds((prev) => prev.filter((s) => s.id !== id))
    } catch (err) {
      console.error('[musik] delete sound:', err)
    }
  }

  async function submitBulk() {
    const lines = bulkText.split('\n').map((l) => l.trim()).filter(Boolean)
    if (lines.length === 0) return
    setBulkLoading(true)
    setBulkResult(null)
    try {
      const res = await fetch('/api/musik/sounds/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filenames: lines }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setBulkResult({ imported: data.imported })
      setBulkText('')
      await loadSounds()
    } catch (err) {
      console.error('[musik] bulk import:', err)
    } finally {
      setBulkLoading(false)
    }
  }

  // Beim Verlassen der Seite stoppen
  useEffect(() => () => audioRef.current?.pause(), [])

  function togglePlay(sound: SoundLibrary) {
    if (!sound.file_path) return

    // Same sound — toggle pause/resume
    if (playingId === sound.id && audioRef.current) {
      if (audioRef.current.paused) {
        audioRef.current.play().catch(console.error)
        setIsPaused(false)
      } else {
        audioRef.current.pause()
        setIsPaused(true)
      }
      return
    }

    // Different sound — stop current, start new
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }

    const url = `/api/musik/sounds/play?path=${encodeURIComponent(sound.file_path)}`
    const audio = new Audio(url)
    audioRef.current = audio
    setPlayingId(sound.id)
    setIsPaused(false)

    audio.play().catch((err) => {
      console.error('[play]', err)
      setPlayingId(null)
    })
    audio.onended = () => {
      setPlayingId(null)
      setIsPaused(false)
    }
  }

  async function openScanModal() {
    setShowScanModal(true)
    setScanResult(null)
    setScanError(null)
    setScanImportResult(null)
    setScanLoading(true)
    try {
      const res = await fetch('/api/musik/sounds/scan')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setScanResult(data)
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unbekannter Fehler')
      console.error('[scan] GET error:', err)
    } finally {
      setScanLoading(false)
    }
  }

  async function runCleanup() {
    setCleanupLoading(true)
    setCleanupResult(null)
    try {
      const res = await fetch('/api/musik/sounds/cleanup', { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setCleanupResult(data)
      await loadSounds()
      const res2 = await fetch('/api/musik/sounds/scan')
      if (res2.ok) setScanResult(await res2.json())
    } catch (err) {
      console.error('[cleanup]', err)
    } finally {
      setCleanupLoading(false)
    }
  }

  async function startScanImport() {
    if (!scanResult) return
    setScanImporting(true)
    setScanImportResult(null)
    try {
      const res = await fetch('/api/musik/sounds/scan', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setScanImportResult(data)
      await loadSounds()
      // refresh counts
      const res2 = await fetch('/api/musik/sounds/scan')
      if (res2.ok) setScanResult(await res2.json())
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Import fehlgeschlagen')
      console.error('[scan] POST error:', err)
    } finally {
      setScanImporting(false)
    }
  }

  function copyPath(path: string, id: string) {
    navigator.clipboard.writeText(path).catch(console.error)
    setCopied(id)
    setTimeout(() => setCopied(null), 1500)
  }

  // ── Derived ──

  const soundCounts: Record<string, number> = {}
  for (const s of sounds) {
    soundCounts[s.category] = (soundCounts[s.category] ?? 0) + 1
  }

  const filteredSounds = sounds.filter((s) => {
    if (soundCat !== 'alle' && s.category !== soundCat) return false
    if (activeTagFilter && !s.tags?.includes(activeTagFilter)) return false
    if (soundSearch) {
      const q = soundSearch.toLowerCase()
      if (
        !s.name.toLowerCase().includes(q) &&
        !s.musical_key?.toLowerCase().includes(q) &&
        !s.tags?.some((t) => t.toLowerCase().includes(q))
      ) return false
    }
    if (bpmMin && s.bpm != null && s.bpm < Number(bpmMin)) return false
    if (bpmMax && s.bpm != null && s.bpm > Number(bpmMax)) return false
    return true
  })

  const bulkLineCount = bulkText.split('\n').filter((l) => l.trim()).length

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <Seite titel="Sounds" unter="hobbys" text={`${filteredSounds.length} von ${sounds.length} Sounds. Abspielen geht nur am PC, dort liegen die Dateien.`}>
        <div className="g-alt g-sounds" style={{ background: 'rgba(38,36,62,.82)' }}>

          {/* Sidebar */}
          <div style={{
            width: '180px',
            flexShrink: 0,
            borderRight: '1px solid var(--line)',
            paddingTop: '0.75rem',
          }}>
            <div style={{ padding: '0 0.75rem 0.5rem', fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
              KATEGORIEN
            </div>
            {(['alle', ...SOUND_CATEGORIES] as const).map((cat) => {
              const count = cat === 'alle' ? sounds.length : (soundCounts[cat] ?? 0)
              const active = soundCat === cat
              return (
                <button
                  key={cat}
                  onClick={() => { setSoundCat(cat); setDisplayLimit(200) }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.45rem 0.75rem',
                    background: active ? 'rgba(255,255,255,.14)' : 'transparent',
                    border: 'none',
                    borderLeft: active ? '2px solid var(--accent)' : '2px solid transparent',
                    cursor: 'pointer',
                    color: active ? 'var(--ink-0)' : 'var(--ink-3)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    textAlign: 'left',
                    textTransform: 'uppercase',
                  }}
                >
                  <span>{cat}</span>
                  <span style={{ fontSize: '0.6rem', color: 'var(--ink-3)' }}>{count}</span>
                </button>
              )
            })}
          </div>

          {/* Main */}
          <div style={{ flex: 1, padding: '1rem 1.25rem', overflow: 'auto' }}>

            {/* Controls row */}
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
              <input
                style={{ ...inputStyle, flex: '1 1 200px', maxWidth: '280px' }}
                placeholder="🔍 Name, Tonart, Tag..."
                value={soundSearch}
                onChange={(e) => { setSoundSearch(e.target.value); setDisplayLimit(200) }}
              />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--ink-3)' }}>BPM</span>
              <input
                style={{ ...inputStyle, width: '65px' }}
                type="number"
                placeholder="min"
                value={bpmMin}
                onChange={(e) => setBpmMin(e.target.value)}
              />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--ink-3)' }}>—</span>
              <input
                style={{ ...inputStyle, width: '65px' }}
                type="number"
                placeholder="max"
                value={bpmMax}
                onChange={(e) => setBpmMax(e.target.value)}
              />
              <button onClick={() => setShowAddSound((v) => !v)} style={btnGhost}>
                {showAddSound ? '✕' : '+ SOUND'}
              </button>
              <button onClick={() => setShowBulkModal(true)} style={btnGhost}>
                ↑ BULK IMPORT
              </button>
              <button onClick={openScanModal} style={btnGhost}>
                📂 BIBLIOTHEK SCANNEN
              </button>
            </div>

            {/* Info bar: counters + active tag filter */}
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.5rem', fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-3)', letterSpacing: '0.04em' }}>
              <span>GESAMT <strong style={{ color: 'var(--ink-1)', fontWeight: 600 }}>{sounds.length}</strong></span>
              {soundCat !== 'alle' && (
                <span>
                  {soundCat.toUpperCase()} <strong style={{ color: 'var(--accent)', fontWeight: 600 }}>{soundCounts[soundCat] ?? 0}</strong>
                </span>
              )}
              {activeTagFilter && (
                <>
                  <span>·</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <span>TAG</span>
                    <strong style={{ color: 'var(--warn)' }}>#{activeTagFilter}</strong>
                    <button
                      onClick={() => setActiveTagFilter(null)}
                      title="Filter aufheben"
                      style={{ background: 'var(--line)', border: 'none', cursor: 'pointer', color: 'var(--ink-2)', fontSize: '0.6rem', padding: '0.1rem 0.3rem', borderRadius: 0 }}
                    >
                      ✕
                    </button>
                  </span>
                </>
              )}
              {filteredSounds.length !== sounds.length && (
                <span style={{ marginLeft: 'auto' }}>{filteredSounds.length} sichtbar</span>
              )}
            </div>

            {/* Add sound form */}
            {showAddSound && (
              <form
                onSubmit={addSound}
                style={{
                  background: 'var(--line)',
                  border: '1px solid var(--line)',
                  borderRadius: 0,
                  padding: '0.75rem',
                  marginBottom: '0.75rem',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                  gap: '0.5rem',
                  alignItems: 'end',
                }}
              >
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={labelStyle}>NAME *</label>
                  <input style={inputStyle} placeholder="kick_hard_001.wav" autoFocus
                    value={soundDraft.name} onChange={(e) => setSoundDraft((d) => ({ ...d, name: e.target.value }))} />
                </div>
                <div>
                  <label style={labelStyle}>KATEGORIE *</label>
                  <select style={inputStyle} value={soundDraft.category}
                    onChange={(e) => setSoundDraft((d) => ({ ...d, category: e.target.value }))}>
                    {SOUND_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>BPM</label>
                  <input style={inputStyle} type="number" placeholder="140"
                    value={soundDraft.bpm} onChange={(e) => setSoundDraft((d) => ({ ...d, bpm: e.target.value }))} />
                </div>
                <div>
                  <label style={labelStyle}>TONART</label>
                  <input style={inputStyle} placeholder="Am"
                    value={soundDraft.musical_key} onChange={(e) => setSoundDraft((d) => ({ ...d, musical_key: e.target.value }))} />
                </div>
                <div>
                  <label style={labelStyle}>TAGS (komma)</label>
                  <input style={inputStyle} placeholder="hard, dark"
                    value={soundDraft.tags} onChange={(e) => setSoundDraft((d) => ({ ...d, tags: e.target.value }))} />
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={labelStyle}>FILE PATH</label>
                  <input style={inputStyle} placeholder="/Sounds/Drums/kick_hard_001.wav"
                    value={soundDraft.file_path} onChange={(e) => setSoundDraft((d) => ({ ...d, file_path: e.target.value }))} />
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button type="submit" disabled={addingSingle} style={btnPrimary}>
                    {addingSingle ? '...' : 'SPEICHERN'}
                  </button>
                </div>
              </form>
            )}

            {/* Sound list */}
            {soundsLoading ? (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--ink-3)', padding: '2rem 0' }}>
                LADE SOUNDS...
              </div>
            ) : filteredSounds.length === 0 ? (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--ink-3)', padding: '2rem 0' }}>
                {sounds.length === 0
                  ? 'Noch keine Sounds. Klicke "+ SOUND" oder "↑ BULK IMPORT".'
                  : 'Keine Sounds mit diesen Filtern.'}
              </div>
            ) : (
              <div>
                {/* Header */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 90px 55px 60px 1fr 60px',
                  gap: '0.5rem',
                  padding: '0.3rem 0.4rem',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.6rem',
                  color: 'var(--ink-3)',
                  letterSpacing: '0.06em',
                  borderBottom: '1px solid rgba(255,255,255,.14)',
                  marginBottom: '0.2rem',
                }}>
                  <span>NAME</span><span>KAT.</span><span>BPM</span><span>KEY</span><span>TAGS</span><span></span>
                </div>
                {filteredSounds.slice(0, displayLimit).map((s) => (
                  <div
                    key={s.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 90px 55px 60px 1fr 60px',
                      gap: '0.5rem',
                      alignItems: 'center',
                      padding: '0.35rem 0.4rem',
                      borderRadius: 0,
                      background: playingId === s.id ? 'rgba(242,123,165,.2)' : 'transparent',
                      borderLeft: playingId === s.id ? '2px solid var(--accent)' : '2px solid transparent',
                    }}
                    onMouseEnter={(e) => { setHoveredId(s.id); if (playingId !== s.id) e.currentTarget.style.background = 'var(--line)' }}
                    onMouseLeave={(e) => { setHoveredId(null); if (playingId !== s.id) e.currentTarget.style.background = 'transparent' }}
                  >
                    {/* Name cell with integrated play button */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', overflow: 'hidden' }}>
                      {s.file_path ? (
                        <button
                          onClick={() => togglePlay(s)}
                          title={playingId === s.id && !isPaused ? 'Pause' : 'Abspielen'}
                          style={{
                            flexShrink: 0,
                            width: '18px',
                            height: '18px',
                            background: playingId === s.id
                              ? 'var(--accent)'
                              : hoveredId === s.id ? 'var(--line-strong)' : 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: playingId === s.id
                              ? 'var(--paper)'
                              : hoveredId === s.id ? 'var(--ink-1)' : 'transparent',
                            fontSize: '0.5rem',
                            borderRadius: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 0,
                          }}
                        >
                          {playingId === s.id && !isPaused ? '⏸' : '▶'}
                        </button>
                      ) : (
                        <span style={{ width: '18px', flexShrink: 0 }} />
                      )}
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--ink-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {s.name}
                      </span>
                    </div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', padding: '0.15rem 0.35rem', borderRadius: 0, background: 'rgba(255,255,255,.14)', color: 'var(--ink-2)', textAlign: 'center', textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.category}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-2)', textAlign: 'center' }}>
                      {s.bpm ?? '—'}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-2)', textAlign: 'center' }}>
                      {s.musical_key ?? '—'}
                    </span>
                    <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', overflow: 'hidden' }}>
                      {s.tags?.map((t, i) => (
                        <button
                          key={`${t}-${i}`}
                          onClick={() => { setActiveTagFilter(activeTagFilter === t ? null : t); setDisplayLimit(200) }}
                          title={activeTagFilter === t ? 'Filter aufheben' : `Nur "${t}" anzeigen`}
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.6rem',
                            padding: '0.15rem 0.4rem',
                            borderRadius: 0,
                            background: activeTagFilter === t ? 'rgba(242,123,165,.2)' : 'rgba(255,255,255,.14)',
                            color: activeTagFilter === t ? 'var(--accent)' : 'var(--ink-2)',
                            border: `1px solid ${activeTagFilter === t ? 'var(--accent)' : 'transparent'}`,
                            cursor: 'pointer',
                          }}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '0.2rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                      {s.file_path && (
                        <button
                          onClick={() => copyPath(s.file_path!, s.id)}
                          title="Pfad kopieren"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: copied === s.id ? 'var(--ok)' : 'var(--ink-3)', fontSize: '0.72rem', padding: '0.1rem 0.25rem' }}
                        >
                          {copied === s.id ? '✓' : '📋'}
                        </button>
                      )}
                      <button
                        onClick={() => deleteSound(s.id)}
                        title="Löschen"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontSize: '0.72rem', padding: '0.1rem 0.25rem' }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--danger)' }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--ink-3)' }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
                {filteredSounds.length > displayLimit && (
                  <div style={{ padding: '1rem 0', textAlign: 'center' }}>
                    <button
                      onClick={() => setDisplayLimit((n) => n + 200)}
                      style={{ ...btnGhost, fontSize: '0.7rem' }}
                    >
                      MEHR LADEN ({filteredSounds.length - displayLimit} weitere)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

      {/* ══ LIBRARY SCAN MODAL ══ */}
      {showScanModal && (
        <>
          <div
            onClick={() => { setShowScanModal(false); setScanImportResult(null) }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(18,17,31,0.5)', backdropFilter: 'blur(4px)', zIndex: 40 }}
          />
          <div style={{
            position: 'fixed',
            top: '50%', left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '460px',
            background: 'var(--card)',
            border: '1px solid var(--line)',
            borderRadius: 0,
            padding: '1.5rem',
            zIndex: 50,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
                SAMPLE LIBRARY SCANNEN
              </span>
              <button onClick={() => { setShowScanModal(false); setScanImportResult(null) }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontSize: '1.1rem' }}>
                ✕
              </button>
            </div>

            {scanLoading && (
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--ink-2)', margin: 0 }}>
                SCANNE ORDNER...
              </p>
            )}

            {scanError && (
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
                color: 'var(--danger)', padding: '0.5rem 0.75rem',
                background: 'rgba(239,106,106,.22)', borderRadius: 0,
              }}>
                {scanError}
              </div>
            )}

            {scanResult && !scanLoading && (
              <>
                <div style={{
                  background: 'var(--line)',
                  border: '1px solid var(--line)',
                  borderRadius: 0,
                  padding: '0.85rem 1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem',
                }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-3)', letterSpacing: '0.06em', marginBottom: '0.2rem' }}>
                    PFAD
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-1)', wordBreak: 'break-all' }}>
                    {scanResult.library_path}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                  {[
                    { label: 'GESAMT', value: scanResult.total_found, color: 'var(--ink-1)' },
                    { label: 'BEREITS IMPORTIERT', value: scanResult.already_imported, color: 'var(--ok)' },
                    { label: 'NEU', value: scanResult.new_files, color: 'var(--accent)' },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{
                      background: 'var(--line)',
                      border: '1px solid var(--line)',
                      borderRadius: 0,
                      padding: '0.75rem',
                      textAlign: 'center',
                    }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', fontWeight: 600, color }}>{value}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.55rem', color: 'var(--ink-3)', letterSpacing: '0.06em', marginTop: '0.2rem' }}>{label}</div>
                    </div>
                  ))}
                </div>

                {scanResult.new_files > scanResult.limit && (
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--warn)', margin: 0 }}>
                    Limit: max. {scanResult.limit} Dateien pro Import. Danach erneut scannen.
                  </p>
                )}

                {scanImportResult && (
                  <div style={{
                    fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
                    color: 'var(--ok)', padding: '0.5rem 0.75rem',
                    background: 'rgba(139,227,160,.18)', borderRadius: 0,
                  }}>
                    ✓ {scanImportResult.imported} Sounds importiert
                    {scanImportResult.remaining > 0 && ` — noch ${scanImportResult.remaining} übrig`}
                  </div>
                )}

                {scanResult.new_files > 0 && (
                  <button
                    onClick={startScanImport}
                    disabled={scanImporting}
                    style={{ ...btnPrimary, opacity: scanImporting ? 0.6 : 1 }}
                  >
                    {scanImporting
                      ? `CLAUDE KATEGORISIERT... (kann 2–3 Min. dauern)`
                      : `${scanResult.will_import} SOUNDS IMPORTIEREN`}
                  </button>
                )}

                {scanResult.new_files === 0 && (
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--ok)', margin: 0 }}>
                    ✓ Alle Dateien bereits importiert.
                  </p>
                )}

                {/* Cleanup duplicates */}
                {sounds.length !== scanResult.already_imported && (
                  <div style={{
                    padding: '0.6rem 0.75rem',
                    background: 'rgba(243,193,75,.18)',
                    border: '1px solid rgba(243,193,75,.18)',
                    borderRadius: 0,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    color: 'var(--warn)',
                  }}>
                    ⚠ {sounds.length - scanResult.already_imported > 0
                      ? `${sounds.length - scanResult.already_imported} Duplikate in der DB erkannt`
                      : 'Mögliche Duplikate erkannt'}
                  </div>
                )}
                {cleanupResult && (
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--ok)', padding: '0.5rem 0.75rem', background: 'rgba(139,227,160,.18)', borderRadius: 0 }}>
                    ✓ {cleanupResult.deleted} Duplikate gelöscht
                  </div>
                )}
                <button
                  onClick={runCleanup}
                  disabled={cleanupLoading}
                  style={{ ...btnDanger, opacity: cleanupLoading ? 0.6 : 1, fontSize: '0.7rem' }}
                >
                  {cleanupLoading ? 'BEREINIGE...' : '🗑 DUPLIKATE BEREINIGEN'}
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* ══ BULK IMPORT MODAL ══ */}
      {showBulkModal && (
        <>
          <div
            onClick={() => { setShowBulkModal(false); setBulkResult(null) }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(18,17,31,0.5)', backdropFilter: 'blur(4px)', zIndex: 40 }}
          />
          <div style={{
            position: 'fixed',
            top: '50%', left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '480px',
            background: 'var(--card)',
            border: '1px solid var(--line)',
            borderRadius: 0,
            padding: '1.5rem',
            zIndex: 50,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
                BULK IMPORT — CLAUDE HAIKU
              </span>
              <button onClick={() => { setShowBulkModal(false); setBulkResult(null) }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontSize: '1.1rem' }}>
                ✕
              </button>
            </div>

            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-2)', lineHeight: 1.6, margin: 0 }}>
              Dateinamen einfügen, einer pro Zeile. Claude erkennt Kategorie + Tags automatisch.
              BPM (60–200) und Tonart (z.B. Am, F#) werden aus dem Dateinamen geparst.
            </p>

            <div>
              <label style={labelStyle}>DATEINAMEN</label>
              <textarea
                style={{ ...inputStyle, minHeight: '160px', resize: 'vertical' }}
                placeholder={'kick_140bpm_hard.wav\nbassline_Am_trap.wav\nsynth_lead_Fm_dark.wav'}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
              />
            </div>

            {bulkResult && (
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                color: 'var(--ok)',
                padding: '0.5rem 0.75rem',
                background: 'rgba(139,227,160,.18)',
                borderRadius: 0,
              }}>
                ✓ {bulkResult.imported} Sounds erfolgreich importiert
              </div>
            )}

            <button
              onClick={submitBulk}
              disabled={bulkLoading || !bulkText.trim()}
              style={{ ...btnPrimary, opacity: bulkLoading || !bulkText.trim() ? 0.5 : 1 }}
            >
              {bulkLoading
                ? 'CLAUDE ANALYSIERT...'
                : `IMPORTIEREN (${bulkLineCount} Sound${bulkLineCount !== 1 ? 's' : ''})`}
            </button>
          </div>
        </>
      )}
    </Seite>
  )
}
