/** Zerlegt „Milch, Eier“ oder mehrere Zeilen in einzelne Artikel. Das Komma in „1,5 l Milch“ trennt nicht. */
export function einzelneArtikel(text: string): string[] {
  const gesehen = new Set<string>()
  return text
    .split(/[\n;]|,(?!\d)/)
    .map((a) => a.replace(/^\s*[-•*]\s*/, '').trim().slice(0, 120))
    .filter((a) => a && !gesehen.has(a.toLowerCase()) && gesehen.add(a.toLowerCase()))
}
