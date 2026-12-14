import type { JobMail, JobOrt } from '@/lib/types'

// Anfragen auf das Stellengesuch kommen über das Portal der Landeszahnärztekammer.
// Der Absender ist dann immer die Kammer, die Praxis steht nur im Text.

export const istBlzk = (email: string | null) => !!email && /@blzk\.de$/i.test(email)

export type Anfrage = { nachname: string } & Pick<JobOrt, 'name' | 'ansprechpartner' | 'telefon' | 'website'> & { email: string }

/** Praxis aus einer Portal-Anfrage lesen. null, wenn es keine ist oder Name und E-Mail fehlen. */
export function leseAnfrage(m: Pick<JobMail, 'von_email' | 'text'>): Anfrage | null {
  if (!istBlzk(m.von_email) || !m.text) return null
  const text = m.text.replace(/\r/g, '')
  // Die Felder stehen unter der Nachricht: Bezeichnung, darunter der Wert.
  const felder = text.slice(Math.max(0, text.search(/\n[ \t]*Titel:[ \t]*\n/)))
  const feld = (name: string) => felder.match(new RegExp(`(?:^|\\n)[ \\t]*${name}:[ \\t]*\\n[ \\t]*([^\\n]*)`))?.[1].trim().slice(0, 200) ?? ''
  const nachname = feld('Nachname')
  const email = feld('E-Mail').toLowerCase()
  if (!nachname || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}$/.test(email)) return null
  const titel = feld('Titel')
  const seite = text.match(/(?:https?:\/\/|www\.)[^\s<>"']+/i)?.[0].replace(/[.,;)]+$/, '')
  return {
    nachname, email,
    name: ['Zahnarztpraxis', titel, nachname].filter(Boolean).join(' '),
    ansprechpartner: [titel, feld('Vorname'), nachname].filter(Boolean).join(' '),
    telefon: feld('Telefon') || null,
    website: seite && !/blzk\.de/i.test(seite) ? (/^http/i.test(seite) ? seite : `https://${seite}`) : null,
  }
}
