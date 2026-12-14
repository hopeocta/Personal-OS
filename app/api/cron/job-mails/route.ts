import { NextRequest, NextResponse } from 'next/server'
import { syncMails } from '@/lib/gmail'

export const maxDuration = 60

/** Täglicher Abruf der Praxis-Mails (Vercel-Cron). */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  try {
    return NextResponse.json({ ok: true, ...(await syncMails()) })
  } catch (err) {
    console.error('[cron/job-mails] error:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Fehler' }, { status: 500 })
  }
}
