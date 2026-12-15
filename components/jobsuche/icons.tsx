import type { JobOrt } from '@/lib/types'

// Eigene Zeichnungen im Stil der GTA-6-Kartensymbole. Nur feste Strings, nie Nutzerdaten.
export const ICON = {
  haus: '<path d="M12 2.5 22 11v10.5h-7V15H9v6.5H2V11z"/>',
  hantel: '<path d="M1 9.5h2V7h4v4h10V7h4v2.5h2v5h-2V17h-4v-4H7v4H3v-2.5H1z"/>',
  zahn: '<path d="M7.5 2C4 2 2.5 5 3 8.500c.4 3 1.500 4 2 7 .4 3 .8 6.500 2.700 6.500C9.800 22 9.500 15.500 12 15.500S14.200 22 16.300 22c1.900 0 2.300-3.500 2.700-6.500.5-3 1.600-4 2-7C21.500 5 20 2 16.500 2 14.500 2 13.500 3 12 3S9.500 2 7.500 2z"/>',
  dollar: '<path d="M10.500 1h3v2.600c2.700.4 4.500 2 4.800 4.600h-3.800c-.2-1-1-1.500-2.400-1.500-1.500 0-2.400.6-2.400 1.600 0 1.100 1.300 1.400 3.300 1.900 3 .7 5.700 1.600 5.700 5 0 2.900-2 4.700-5.200 5.200V23h-3v-2.600c-3.200-.4-5.200-2.200-5.300-5.200H9c.2 1.400 1.300 2.100 3 2.100s2.700-.7 2.700-1.800c0-1.200-1.300-1.500-3.300-2-2.800-.7-5.600-1.600-5.600-4.900 0-2.700 1.900-4.500 4.700-5z"/>',
  pfeil: '<path d="M12 1.500 21 22l-9-4.500L3 22z"/>',
  buch: '<path d="M2 3.500 11 6v15L2 18.500zM22 3.500 13 6v15l9-2.500z"/>',
  sack: '<path fill-rule="evenodd" d="M8 1.500h8L14.500 6h-5zM9 7.500h6c4 3 6 6.500 6 9.500 0 3.500-3 5.500-9 5.500S3 20.500 3 17c0-3 2-6.500 6-9.500zm2.200 2v1.300c-1.500.3-2.400 1.200-2.400 2.500 0 1.700 1.400 2.200 2.800 2.500 1 .2 1.500.4 1.500.9s-.5.8-1.200.8c-.9 0-1.400-.4-1.500-1.100H8.600c.1 1.500 1 2.400 2.600 2.700v1.300h1.600v-1.300c1.500-.2 2.500-1.100 2.500-2.600 0-1.700-1.400-2.200-2.800-2.500-1-.2-1.500-.4-1.500-.9 0-.4.400-.7 1.100-.7s1.200.3 1.300 1h1.700c-.1-1.400-.9-2.300-2.300-2.600V9.500z"/>',
  kreuz: '<path d="m5 2.500 7 7 7-7L21.500 5l-7 7 7 7-2.500 2.500-7-7-7 7L2.500 19l7-7-7-7z"/>',
  brief: '<path d="M1.5 4.500h21L12 13zM1.500 7.500 12 16l10.500-8.500v12h-21z"/>',
  nadel: '<path fill-rule="evenodd" d="M12 1.500c4.400 0 7.500 3.200 7.500 7.300 0 5-5 9.700-7.500 13.700C9.500 18.500 4.500 13.800 4.500 8.800c0-4.100 3.100-7.300 7.500-7.300zm0 4.300a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',
  kalender: '<path fill-rule="evenodd" d="M6 1.500h3V4h6V1.500h3V4h3.500v18h-19V4H6zM5.500 10v9h13v-9z"/>',
  stern: '<path d="m12 1.500 3.200 6.900 7.300.9-5.400 5.100 1.400 7.400L12 18.100l-6.500 3.700 1.400-7.400L1.500 9.300l7.300-.9z"/>',
  note: '<path d="M8 4.500 21 1.500v15.200a3.800 3.800 0 1 1-3-3.700V7.200L11 8.800v10.400a3.800 3.800 0 1 1-3-3.700z"/>',
  uhr: '<path d="M10.2 3.500h3.600v7.600l5 3.600-2.100 3-6.500-4.700z"/>',
  blase: '<path d="M2 3h20v14H12l-6 5v-5H2z"/>',
  kacheln: '<path d="M2.500 2.500h8v8h-8zM13.500 2.500h8v8h-8zM2.500 13.500h8v8h-8zM13.500 13.500h8v8h-8z"/>',
  person: '<path d="M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM2.5 22c0-5 4-8 9.500-8s9.500 3 9.500 8z"/>',
  welle: '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M2.500 9q2.400-3 4.800 0t4.800 0 4.800 0 4.800 0M2.500 15q2.400-3 4.800 0t4.800 0 4.800 0 4.800 0"/>',
  korb: '<path fill-rule="evenodd" d="M12 1 20.6 9.6H23L20 23H4L1 9.6h2.400zM12 4.600l-5 5h10zM6.600 12.300l.7 8.200H9l-.3-8.200zM10.900 12.300v8.200h2.200v-8.200zM15.300 12.300l-.3 8.200h1.700l.7-8.200z"/>',
  plus: '<path d="M9.500 2h5v7.500H22v5h-7.500V22h-5v-7.500H2v-5h7.500z"/>',
} as const
export type IconName = keyof typeof ICON

export const svg = (name: IconName) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`

export type Aussehen = { f: string; i: string; icon: IconName; buchstaben?: string; mj?: boolean }

/** Symbol oder Anfangsbuchstaben. Durch den Filter kommen nur Buchstaben und Ziffern ins Markup. */
export function zeichen(a: Aussehen): string {
  const b = a.buchstaben?.replace(/[^\p{L}\p{N}]/gu, '')
  if (!b) return svg(a.icon)
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="${b.length > 1 ? 19 : 21.5}" text-anchor="middle" style="font:400 ${b.length > 1 ? 20 : 27}px/1 var(--kopf)">${b}</text></svg>`
}
const initialen = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] ?? '').join('').toUpperCase()
const TINTE = '#1b1a2b'

const STATUS_LOOK: Record<JobOrt['status'], Aussehen> = {
  Offen: { f: '#ffffff', i: TINTE, icon: 'zahn' },
  Beworben: { f: TINTE, i: '#f27ba5', icon: 'zahn' },
  Pending: { f: '#8be3a0', i: TINTE, icon: 'zahn' },
  Angebot: { f: '#8be3a0', i: TINTE, icon: 'dollar' },
  Absage: { f: '#8f8ca6', i: TINTE, icon: 'kreuz' },
}
export const BRIEF: Aussehen = { f: '#f3c14b', i: TINTE, icon: 'brief' }

export function aussehen(o: Pick<JobOrt, 'typ' | 'status' | 'name'>): Aussehen {
  if (o.typ === 'zuhause') return { f: '#3fe0c5', i: TINTE, icon: 'haus' }
  if (o.typ === 'fitx') return { f: '#b7c0fb', i: TINTE, icon: 'hantel' }
  if (o.typ === 'ort') return { f: '#f7a56b', i: TINTE, icon: 'nadel' }
  if (o.typ === 'see') return { f: '#8fd8f5', i: TINTE, icon: 'welle' }
  if (o.typ === 'markt') return { f: '#e8e8f8', i: TINTE, icon: 'korb' }
  if (o.typ === 'minijob') {
    const look = { Offen: { f: '#8be3a0', i: TINTE }, Beworben: { f: TINTE, i: '#8be3a0' }, Pending: { f: '#f3c14b', i: TINTE }, Angebot: { f: '#8be3a0', i: TINTE }, Absage: { f: '#8f8ca6', i: TINTE } }[o.status]
    return { ...look, icon: 'dollar', buchstaben: 'MJ', mj: true }
  }
  if (o.typ === 'freund') return { f: '#f27ba5', i: TINTE, icon: 'nadel', buchstaben: initialen(o.name) }
  return STATUS_LOOK[o.status]
}

export function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICON[name] }} />
}

export function Kachel({ a }: { a: Aussehen }) {
  return (
    <span className={`g-ic${a.mj ? ' mj' : ''}`} style={{ '--f': a.f, '--i': a.i } as React.CSSProperties} dangerouslySetInnerHTML={{ __html: zeichen(a) }} />
  )
}
