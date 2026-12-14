'use client'
import { useEffect, useState } from 'react'

type Week = { week: string; planned: number; done: number; pct: number | null }
type Athlete = {
  id: string
  name: string
  dataSource: string
  planWeek: number | null
  currentPhase: { name: string; goal: string } | null
  thisWeek: { planned: number; done: number; pct: number | null }
  weeks4: Week[]
  avgCompliance: number | null
  phaseHealth: 'good' | 'ok' | 'behind' | null
  garminActsThisWeek: number | null
  lastCtl: number | null
  lastAtl: number | null
  lastAcwr: number | null
  acwrStatus: string | null
  acwrLabel: string | null
  trainingStatusLabel: string | null
  lastTss: number | null
}

const HEALTH_COL = { good: '#8be3a0', ok: '#f3c14b', behind: '#ff8f8f' }
const HEALTH_BG  = { good: 'rgba(139,227,160,.18)', ok: 'rgba(243,193,75,.18)', behind: 'rgba(239,106,106,.22)' }
const HEALTH_LABEL = { good: 'auf Plan', ok: 'fast auf Plan', behind: 'im Rückstand' }
const BAR_COL    = { good: '#8be3a0', ok: '#f3c14b', behind: '#ef6a6a' }

function compliance(pct: number | null): 'good' | 'ok' | 'behind' {
  if (pct === null) return 'ok'
  return pct >= 80 ? 'good' : pct >= 60 ? 'ok' : 'behind'
}

export function AthletenUbersicht() {
  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    fetch('/api/training/athletes-overview')
      .then(r => r.json())
      .then(d => { setAthletes(d.athletes ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  if (loading || athletes.length === 0) return null

  return (
    <div className="card" style={{ padding: '1rem 1.25rem' }}>
      <div className="panel-label" style={{ marginBottom: '0.875rem' }}>Athleten · Trainingsüberblick</div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {athletes.map(a => {
          const hk = a.phaseHealth ?? 'ok'
          const hc = HEALTH_COL[hk]
          const hb = HEALTH_BG[hk]

          const isSelf = a.id === 'me'
        const cardContent = (
              <div style={{
                background: 'var(--color-background-secondary)',
                border: '0.5px solid var(--color-border-tertiary)',
                borderRadius: '0',
                padding: '10px 12px',
                transition: 'border-color 0.15s',
              }}>
                {/* Zeile 1: Name + Phase-Badge + Phase-Health */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 3, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-text-primary)' }}>
                    {a.name}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                    {a.dataSource === 'tp' ? 'TrainingPeaks' : 'Garmin'}
                    {a.planWeek ? ` · Woche ${a.planWeek}` : ''}
                  </span>
                  {a.currentPhase && (
                    <span style={{
                      fontSize: 11, fontWeight: 500,
                      background: 'var(--color-background-primary)',
                      border: '0.5px solid var(--color-border-secondary)',
                      borderRadius: 0, padding: '1px 8px',
                      color: 'var(--color-text-secondary)',
                    }}>
                      {a.currentPhase.name}
                    </span>
                  )}
                  {isSelf ? (
                    // Für "Ich": Garmin ACWR-Status statt Plan-Compliance
                    a.acwrLabel && (() => {
                      const ok = a.acwrStatus === 'OPTIMAL'
                      const hi = a.acwrStatus === 'HIGH'
                      const col = ok ? '#8be3a0' : hi ? '#ff8f8f' : '#f3c14b'
                      const bg  = ok ? 'rgba(139,227,160,.18)' : hi ? 'rgba(239,106,106,.22)' : 'rgba(243,193,75,.18)'
                      return (
                        <span style={{ fontSize: 11, fontWeight: 500, background: bg, color: col, borderRadius: 0, padding: '1px 8px' }}>
                          {a.acwrLabel}
                          {a.trainingStatusLabel ? ` · ${a.trainingStatusLabel}` : ''}
                        </span>
                      )
                    })()
                  ) : (
                    a.phaseHealth && (
                      <span style={{
                        fontSize: 11, fontWeight: 500,
                        background: hb, color: hc,
                        borderRadius: 0, padding: '1px 8px',
                      }}>
                        {HEALTH_LABEL[hk]}
                      </span>
                    )
                  )}
                </div>

                {/* Zeile 2: Phasenziel */}
                {a.currentPhase && (
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 8, lineHeight: 1.4 }}>
                    Ziel: {a.currentPhase.goal}
                    {isSelf ? (
                      a.lastAcwr !== null && (
                        <span style={{ marginLeft: 8 }}>
                          · ACWR {a.lastAcwr}
                          {a.lastCtl ? ` · CTL ${a.lastCtl}` : ''}
                        </span>
                      )
                    ) : (
                      (a.lastCtl || a.lastTss) && (
                        <span style={{ marginLeft: 8 }}>
                          {a.lastCtl ? `· CTL ${a.lastCtl}` : ''}
                          {a.lastTss ? `· TSS ${a.lastTss}` : ''}
                        </span>
                      )
                    )}
                  </div>
                )}

                {/* Zeile 3: Diese Woche + 4-Wochen-Bars */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flexShrink: 0 }}>
                    {isSelf ? (
                      <>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 500, color: 'var(--color-text-primary)' }}>
                          {a.garminActsThisWeek ?? 0}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)', marginLeft: 4 }}>
                          Einheiten
                        </span>
                      </>
                    ) : (
                      <>
                        <span style={{
                          fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 500,
                          color: a.thisWeek.pct !== null ? HEALTH_COL[compliance(a.thisWeek.pct)] : 'var(--color-text-secondary)',
                        }}>
                          {a.thisWeek.done}/{a.thisWeek.planned}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)', marginLeft: 4 }}>
                          diese Wo
                        </span>
                      </>
                    )}
                  </div>

                  {/* 4-Wochen Mini-Bars — für "Ich" ausgeblendet (Compliance unvollständig wegen Runna) */}
                  {!isSelf && (
                    <>
                      <div style={{ flex: 1, display: 'flex', gap: 3, alignItems: 'flex-end', height: 24 }}>
                        {a.weeks4.map((w, i) => {
                          const ck = compliance(w.pct)
                          const pct = w.pct ?? 0
                          const h = Math.max(4, Math.round(pct / 100 * 24))
                          return (
                            <div key={i} style={{
                              flex: 1, height: '100%', display: 'flex', alignItems: 'flex-end',
                              background: 'var(--color-border-tertiary)', borderRadius: 0,
                            }}>
                              <div style={{
                                width: '100%', height: h,
                                background: BAR_COL[ck], borderRadius: 0,
                                transition: 'height 0.3s',
                              }} title={`${pct}% · ${w.done}/${w.planned}`} />
                            </div>
                          )
                        })}
                        {a.weeks4.length === 0 && (
                          <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Noch keine Daten</span>
                        )}
                      </div>
                      {a.avgCompliance !== null && (
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: HEALTH_COL[compliance(a.avgCompliance)], flexShrink: 0 }}>
                          Ø {a.avgCompliance}%
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
        )

        return isSelf
          ? <div key={a.id}>{cardContent}</div>
          : <a key={a.id} href={`/p/${a.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>{cardContent}</a>
      })}
      </div>
    </div>
  )
}
