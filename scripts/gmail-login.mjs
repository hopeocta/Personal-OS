// Verbindet dein Gmail-Konto mit der Jobsuche (lesen + senden).
// Öffnet den Google-Login im Browser und speichert den Zugang in Supabase (gmail_auth).
// Im Google-Status "Test" läuft er nach 7 Tagen ab, dann einfach neu starten.
//
// Aufruf:  node scripts/gmail-login.mjs
// Optional: node scripts/gmail-login.mjs "C:\Pfad\client_secret_....json"

import { config } from 'dotenv'
config({ path: '.env.local', quiet: true })

import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { google } from 'googleapis'
import { createClient } from '@supabase/supabase-js'

const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/gmail.send']

function findeDatei() {
  if (process.argv[2]) return process.argv[2]
  for (const ordner of [join(homedir(), 'Documents', 'google-oauth'), join(homedir(), 'Downloads')]) {
    if (!existsSync(ordner)) continue
    const datei = readdirSync(ordner).find((n) => n.startsWith('client_secret_') && n.endsWith('.json'))
    if (datei) return join(ordner, datei)
  }
  return null
}

function ende(text) {
  console.error(`\nFehler: ${text}`)
  process.exit(1)
}

const datei = findeDatei()
if (!datei || !existsSync(datei)) ende('Zugangsdatei client_secret_....json nicht gefunden.')
const client = JSON.parse(readFileSync(datei, 'utf8')).installed
if (!client?.client_id || !client?.client_secret) ende('Die Datei ist kein Client vom Typ "Desktop-App".')

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) ende('Supabase-Zugang fehlt in .env.local.')

const state = randomBytes(16).toString('hex')
let auth

const server = createServer(async (req, res) => {
  const ziel = new URL(req.url, 'http://127.0.0.1')
  if (ziel.pathname !== '/') return res.writeHead(404).end()
  const antwort = (text) =>
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(`<h1 style="font-family:sans-serif">${text}</h1>`)
  if (ziel.searchParams.get('state') !== state) return antwort('Ungültige Anfrage.')
  const code = ziel.searchParams.get('code')
  if (!code) {
    antwort('Abgebrochen. Du kannst das Fenster schließen.')
    return ende('Login wurde abgebrochen.')
  }
  try {
    const { tokens } = await auth.getToken(code)
    const fehlt = SCOPES.filter((s) => !tokens.scope?.includes(s))
    if (fehlt.length) throw new Error('Bitte beim Login beide Häkchen setzen (E-Mails lesen und senden).')
    if (!tokens.refresh_token) throw new Error('Google hat keinen dauerhaften Zugang geschickt.')
    auth.setCredentials(tokens)
    const { data } = await google.gmail({ version: 'v1', auth }).users.getProfile({ userId: 'me' })
    const { error } = await createClient(url, key).from('gmail_auth').upsert({
      user_id: 'me',
      email: data.emailAddress,
      client_id: client.client_id,
      client_secret: client.client_secret,
      refresh_token: tokens.refresh_token,
      fehler: null,
      updated_at: new Date().toISOString(),
    })
    if (error) throw new Error(error.message)
    antwort('Verbunden. Du kannst das Fenster schließen.')
    console.log(`\nFertig: ${data.emailAddress} ist mit der Jobsuche verbunden.`)
    setTimeout(() => process.exit(0), 500)
  } catch (err) {
    antwort('Das hat nicht geklappt. Details stehen im Terminal.')
    setTimeout(() => ende(err.message), 500)
  }
})

server.listen(0, '127.0.0.1', () => {
  auth = new google.auth.OAuth2(client.client_id, client.client_secret, `http://127.0.0.1:${server.address().port}/`)
  const login = auth.generateAuthUrl({ access_type: 'offline', prompt: 'consent select_account', scope: SCOPES, state })
  console.log('Der Google-Login öffnet sich im Browser. Wähl das Konto, an das die Praxen schreiben.')
  console.log(`Falls nichts aufgeht, öffne diesen Link:\n\n${login}\n`)
  if (process.platform === 'win32') execFile('rundll32', ['url.dll,FileProtocolHandler', login])
})
setTimeout(() => ende('Zeit abgelaufen (5 Minuten). Bitte neu starten.'), 300_000)
