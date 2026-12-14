import 'server-only'
import type { CalendarEvent, TrainingPlanSession } from '@/lib/types'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

const SPORT_ICON: Record<string, string> = {
  run: '🏃', bike: '🚴', swim: '🏊', strength: '🏋', brick: '⚡',
}

// Geplante Trainingseinheiten als ganztägige Kalender-Events.
// Läufe NICHT (kommen via Garmin-iCal, da Runna sie an Garmin sendet) und keine Ruhetage
// → nur Rad/Schwimmen/Kraft, die Garmin nicht kennt. Verhindert Doppel-Einträge.
export async function fetchTrainingEvents(fromStr: string, toStr: string): Promise<CalendarEvent[]> {
  const { data, error } = await supabaseAdmin
    .from('training_plan_sessions')
    .select('*')
    .eq('user_id', 'me')
    .not('sport', 'in', '(rest,run)')
    .gte('date', fromStr)
    .lte('date', toStr)
    .order('date', { ascending: true })
    .order('sort_order', { ascending: true })
  if (error) {
    console.error('[calendar] training fetch error:', error)
    return []
  }
  return (data as TrainingPlanSession[]).map((s) => {
    const metric = [
      s.distance_km != null ? `${s.distance_km} km` : null,
      s.duration_min != null ? `${s.duration_min} min` : null,
    ].filter(Boolean).join(' · ')
    const desc = [
      s.hf_zone ? `Zone ${s.hf_zone}${s.hf_range ? ` (${s.hf_range})` : ''}` : null,
      s.watts_indoor ? `Indoor ${s.watts_indoor}` : null,
      s.details,
    ].filter(Boolean).join(' — ')
    return {
      id: `train-${s.id}`,
      title: `${SPORT_ICON[s.sport] ?? '•'} ${s.title}${metric ? ` · ${metric}` : ''}`,
      start: `${s.date}T00:00:00`,
      end: `${s.date}T23:59:59`,
      allDay: true,
      description: desc || null,
      location: null,
      source: 'training',
      sport: s.sport,
    }
  })
}
