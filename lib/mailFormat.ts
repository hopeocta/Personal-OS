export type Anhang = { name: string; typ: string; base64: string }

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64')
const inZeilen = (s: string) => s.replace(/(.{76})(?=.)/g, '$1\r\n')

/** Umlaute in Kopfzeilen. Ein Block darf höchstens 75 Zeichen lang sein, deshalb wird gestückelt. */
function kopfText(s: string): string {
  const bloecke: string[] = []
  let block = ''
  for (const z of s.replace(/[\r\n]+/g, ' ')) {
    if (Buffer.byteLength(block + z) > 42) { bloecke.push(block); block = '' }
    block += z
  }
  return [...bloecke, block].map((b) => `=?UTF-8?B?${b64(b)}?=`).join('\r\n ')
}

/** Fertige E-Mail (RFC 822) mit Text und Anhängen. Den Absender setzt Gmail selbst. */
export function baueMail(p: { an: string; betreff: string; text: string; referenz: string; anhaenge: Anhang[] }): string {
  const grenze = `pos-${crypto.randomUUID()}`
  return [
    `To: ${p.an}`,
    `Subject: ${kopfText(p.betreff)}`,
    ...(p.referenz ? [`In-Reply-To: ${p.referenz}`, `References: ${p.referenz}`] : []),
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${grenze}"`,
    '',
    `--${grenze}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    inZeilen(b64(p.text.replace(/\r?\n/g, '\r\n'))),
    ...p.anhaenge.flatMap((a) => [
      `--${grenze}`,
      `Content-Type: ${a.typ}`,
      'Content-Transfer-Encoding: base64',
      // Ältere Programme lesen filename (ohne Umlaute), alle anderen filename*.
      `Content-Disposition: attachment; filename="${a.name.normalize('NFD').replace(/[^\x20-\x7e]|["\\]/g, '')}";\r\n filename*=UTF-8''${encodeURIComponent(a.name).replace(/['()*]/g, (z) => `%${z.charCodeAt(0).toString(16).toUpperCase()}`)}`,
      '',
      inZeilen(a.base64),
    ]),
    `--${grenze}--`,
    '',
  ].join('\r\n')
}
