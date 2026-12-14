import { NextResponse } from 'next/server'
import { syncMails, GmailNichtVerbunden } from '@/lib/gmail'

export const maxDuration = 60

export async function POST() {
  try {
    return NextResponse.json(await syncMails())
  } catch (err) {
    const text = err instanceof Error ? err.message : 'Mail-Abruf fehlgeschlagen'
    return NextResponse.json({ error: text }, { status: err instanceof GmailNichtVerbunden ? 409 : 502 })
  }
}
