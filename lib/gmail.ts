import 'server-only'
import { google, gmail_v1 } from 'googleapis'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

// Bei diesen Anbietern zählt nur die genaue Adresse, nicht die Domain.
const FREEMAIL = new Set([
  'gmail.com', 'googlemail.com', 'gmx.de', 'gmx.net', 'web.de', 't-online.de', 'outlook.com', 'outlook.de',
  'hotmail.com', 'hotmail.de', 'live.de', 'yahoo.de', 'yahoo.com', 'icloud.com', 'me.com', 'freenet.de',
  'mail.de', 'posteo.de', 'arcor.de', 'aol.com', 'mailbox.org', 'proton.me',
])

// Damit auch Mails von noch unbekannten Praxen gefunden werden.
const STICHWORTE = [
  'assistenzzahnarzt', 'assistenzzahnärztin', 'vorbereitungsassistent', 'vorbereitungsassistenz',
  'assistenzzeit', 'stellengesuch', 'zahnarztpraxis',
]

type Zugang = { email: string; client_id: string; client_secret: string; refresh_token: string }
type Mail = gmail_v1.Schema$Message

export class GmailNichtVerbunden extends Error {}

async function verbinde(): Promise<{ gmail: gmail_v1.Gmail; email: string }> {
  const { data, error } = await supabaseAdmin
    .from('gmail_auth')
    .select('email, client_id, client_secret, refresh_token')
    .eq('user_id', 'me')
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new GmailNichtVerbunden('Gmail ist noch nicht verbunden')
  const z = data as Zugang
  const auth = new google.auth.OAuth2(z.client_id, z.client_secret)
  auth.setCredentials({ refresh_token: z.refresh_token })
  return { gmail: google.gmail({ version: 'v1', auth }), email: z.email.toLowerCase() }
}

/** Abgelaufenen Login in eine klare Meldung übersetzen. */
function meldung(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err)
  return /invalid_grant/i.test(text) ? 'Gmail-Anmeldung abgelaufen, bitte neu verbinden' : text
}

async function merkeSync(fehler: string | null): Promise<void> {
  const { error } = await supabaseAdmin
    .from('gmail_auth')
    .update(fehler ? { fehler } : { fehler: null, letzter_sync: new Date().toISOString() })
    .eq('user_id', 'me')
  if (error) console.error('[gmail] Sync-Status nicht gespeichert:', error)
}

function kopf(mail: Mail, name: string): string {
  return mail.payload?.headers?.find((h) => h.name?.toLowerCase() === name)?.value ?? ''
}

function adressen(feld: string): string[] {
  return (feld.match(/[^\s<>,;"']+@[^\s<>,;"']+/g) ?? []).map((a) => a.toLowerCase())
}

function teil(p: gmail_v1.Schema$MessagePart | undefined, mime: string): string | null {
  if (!p) return null
  if (p.mimeType === mime && p.body?.data && !p.filename) {
    return Buffer.from(p.body.data, 'base64url').toString('utf8')
  }
  for (const kind of p.parts ?? []) {
    const fund = teil(kind, mime)
    if (fund) return fund
  }
  return null
}

function mailText(mail: Mail): string {
  const plain = teil(mail.payload, 'text/plain')
  const roh =
    plain ??
    (teil(mail.payload, 'text/html') ?? mail.snippet ?? '')
      .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  return roh.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 20000)
}

const domain = (adresse: string) => adresse.split('@')[1] ?? ''

type Kontakt = { id: string; email: string; status: string }

async function ladeKontakte(): Promise<Kontakt[]> {
  const { data, error } = await supabaseAdmin
    .from('jobsuche_orte')
    .select('id, email, status')
    .eq('user_id', 'me')
    .eq('typ', 'praxis')
    .not('email', 'is', null)
  if (error) throw new Error(error.message)
  return (data ?? []).map((k) => ({ id: k.id, status: k.status, email: String(k.email).toLowerCase() }))
}

function findePraxis(kontakte: Kontakt[], gegenueber: string[]): string | null {
  const genau = kontakte.find((k) => gegenueber.includes(k.email))
  if (genau) return genau.id
  const gleicheDomain = kontakte.filter(
    (k) => !FREEMAIL.has(domain(k.email)) && gegenueber.some((g) => domain(g) === domain(k.email)),
  )
  // Mehrere Praxen mit gleicher Domain: lieber offen lassen als falsch zuordnen.
  return gleicheDomain.length === 1 ? gleicheDomain[0].id : null
}

/** Antwort einer Praxis: aus Offen/Beworben wird automatisch Pending. */
async function setzePending(praxisIds: string[]): Promise<void> {
  if (!praxisIds.length) return
  const { error } = await supabaseAdmin
    .from('jobsuche_orte')
    .update({ status: 'Pending', updated_at: new Date().toISOString() })
    .in('id', [...new Set(praxisIds)])
    .in('status', ['Offen', 'Beworben'])
  if (error) throw new Error(error.message)
}

/** Nicht zugeordnete Mails nachträglich zuordnen, z.B. nach dem Eintragen einer E-Mail-Adresse. */
export async function ordneMailsZu(): Promise<void> {
  const kontakte = await ladeKontakte()
  const { data, error } = await supabaseAdmin
    .from('jobsuche_mails')
    .select('id, thread_id, richtung, von_email, an_email')
    .eq('user_id', 'me')
    .is('praxis_id', null)
  if (error) throw new Error(error.message)
  const pending: string[] = []
  for (const m of data ?? []) {
    const praxis = findePraxis(kontakte, adressen(String((m.richtung === 'ein' ? m.von_email : m.an_email) ?? '')))
    if (!praxis) continue
    const { error: e } = await supabaseAdmin
      .from('jobsuche_mails').update({ praxis_id: praxis, ignoriert: false }).eq('id', m.id)
    if (e) throw new Error(e.message)
    if (m.richtung === 'ein') pending.push(praxis)
  }
  await setzePending(pending)
}

async function speichere(mails: Mail[], eigene: string, kontakte: Kontakt[]): Promise<number> {
  if (!mails.length) return 0
  const threads = [...new Set(mails.map((m) => m.threadId ?? ''))]
  const { data: bekannt, error: e1 } = await supabaseAdmin
    .from('jobsuche_mails').select('thread_id, praxis_id').in('thread_id', threads).not('praxis_id', 'is', null)
  if (e1) throw new Error(e1.message)
  const proThread = new Map((bekannt ?? []).map((b) => [b.thread_id as string, b.praxis_id as string]))

  const zeilen = mails.map((m) => {
    const von = kopf(m, 'from')
    const vonEmail = adressen(von).at(-1) ?? ''
    const an = adressen(`${kopf(m, 'to')},${kopf(m, 'cc')}`)
    const richtung = m.labelIds?.includes('SENT') || vonEmail === eigene ? 'aus' : 'ein'
    const praxis = findePraxis(kontakte, richtung === 'ein' ? [vonEmail] : an) ?? proThread.get(m.threadId ?? '') ?? null
    if (praxis && m.threadId) proThread.set(m.threadId, praxis)
    return {
      id: m.id ?? '',
      thread_id: m.threadId ?? '',
      praxis_id: praxis,
      richtung,
      von_name: von.replace(/<[^>]*>/, '').replace(/"/g, '').trim() || null,
      von_email: vonEmail || null,
      an_email: an.join(', ') || null,
      betreff: kopf(m, 'subject') || null,
      text: mailText(m),
      rfc_message_id: kopf(m, 'message-id') || null,
      gesendet_am: new Date(Number(m.internalDate)).toISOString(),
      gelesen: richtung === 'aus' || !m.labelIds?.includes('UNREAD'),
    }
  })
  const { error } = await supabaseAdmin.from('jobsuche_mails').upsert(zeilen, { onConflict: 'id', ignoreDuplicates: true })
  if (error) throw new Error(error.message)
  await setzePending(zeilen.filter((z) => z.richtung === 'ein' && z.praxis_id).map((z) => String(z.praxis_id)))
  return zeilen.length
}

/** Praxis-Mails der letzten 90 Tage holen. Gmail bleibt unverändert, es wird nur gelesen. */
export async function syncMails(): Promise<{ neu: number }> {
  try {
    const { gmail, email } = await verbinde()
    const kontakte = await ladeKontakte()
    const ziele = [...new Set(kontakte.map((k) => (FREEMAIL.has(domain(k.email)) ? k.email : domain(k.email))))]

    // Kontakte in Blöcken abfragen, damit die Suchanfrage nicht zu lang wird.
    const suchen = [`-category:promotions {${STICHWORTE.map((s) => `"${s}"`).join(' ')}}`]
    for (let i = 0; i < ziele.length; i += 20) {
      suchen.push(`{${ziele.slice(i, i + 20).map((z) => `from:${z} to:${z}`).join(' ')}}`)
    }

    const ids = new Set<string>()
    for (const suche of suchen) {
      const { data } = await gmail.users.messages.list({ userId: 'me', q: `newer_than:90d ${suche}`, maxResults: 100 })
      for (const m of data.messages ?? []) if (m.id) ids.add(m.id)
    }

    const alle = [...ids]
    const vorhanden = new Set<string>()
    for (let i = 0; i < alle.length; i += 100) {
      const { data, error } = await supabaseAdmin.from('jobsuche_mails').select('id').in('id', alle.slice(i, i + 100))
      if (error) throw new Error(error.message)
      for (const z of data ?? []) vorhanden.add(z.id as string)
    }

    // Gmail liefert die neuesten zuerst. Älteste zuerst speichern, damit Antworten die Zuordnung ihres Threads erben.
    const fehlend = alle.filter((id) => !vorhanden.has(id)).reverse()
    let neu = 0
    for (let i = 0; i < fehlend.length; i += 10) {
      const block = await Promise.all(
        fehlend.slice(i, i + 10).map((id) => gmail.users.messages.get({ userId: 'me', id, format: 'full' })),
      )
      const mails = block.map((b) => b.data).filter((m) => !m.labelIds?.includes('DRAFT'))
      neu += await speichere(mails, email, kontakte)
    }
    await merkeSync(null)
    return { neu }
  } catch (err) {
    if (err instanceof GmailNichtVerbunden) throw err
    const text = meldung(err)
    console.error('[gmail] Sync fehlgeschlagen:', text)
    await merkeSync(text)
    throw new Error(text)
  }
}

export type Anhang = { name: string; typ: string; base64: string }

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64')
const inZeilen = (s: string) => s.replace(/(.{76})/g, '$1\r\n')

export async function sendeMail(p: {
  an: string
  betreff: string
  text: string
  praxisId: string | null
  antwortAuf: string | null
  anhaenge: Anhang[]
}): Promise<void> {
  const { gmail, email } = await verbinde()

  let threadId: string | undefined
  let referenz = ''
  if (p.antwortAuf) {
    const { data, error } = await supabaseAdmin
      .from('jobsuche_mails').select('thread_id, rfc_message_id').eq('id', p.antwortAuf).maybeSingle()
    if (error) throw new Error(error.message)
    threadId = data?.thread_id
    referenz = String(data?.rfc_message_id ?? '').replace(/[\r\n]/g, '')
  }

  const grenze = `pos-${crypto.randomUUID()}`
  const zeilen = [
    `To: ${p.an}`,
    `Subject: =?UTF-8?B?${b64(p.betreff)}?=`,
    ...(referenz ? [`In-Reply-To: ${referenz}`, `References: ${referenz}`] : []),
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${grenze}"`,
    '',
    `--${grenze}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    inZeilen(b64(p.text)),
    ...p.anhaenge.flatMap((a) => [
      `--${grenze}`,
      `Content-Type: ${a.typ}`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename*=UTF-8''${encodeURIComponent(a.name)}`,
      '',
      inZeilen(a.base64),
    ]),
    `--${grenze}--`,
  ]

  let id: string
  try {
    const { data } = await gmail.users.messages.send({
      userId: 'me',
      requestBody: { raw: Buffer.from(zeilen.join('\r\n')).toString('base64url'), threadId },
    })
    id = data.id ?? ''
  } catch (err) {
    throw new Error(meldung(err))
  }

  // Ab hier ist die Mail raus. Fehler nur loggen, sonst würde man sie doppelt senden.
  try {
    const { data } = await gmail.users.messages.get({ userId: 'me', id, format: 'full' })
    await speichere([data], email, await ladeKontakte())
    if (p.praxisId) {
      const { error: e1 } = await supabaseAdmin.from('jobsuche_mails').update({ praxis_id: p.praxisId }).eq('id', id)
      const { error: e2 } = await supabaseAdmin
        .from('jobsuche_orte')
        .update({ status: 'Beworben', updated_at: new Date().toISOString() })
        .eq('id', p.praxisId)
        .eq('status', 'Offen')
      if (e1 || e2) throw new Error((e1 ?? e2)?.message)
    }
  } catch (err) {
    console.error('[gmail] Gesendet, aber nicht gespeichert:', err)
  }
}
