import { NextRequest, NextResponse } from 'next/server'
import { loescheUnterlage, MAX_DATEI, pruefeName, uploadAdresse } from '@/lib/unterlagen'

/** Upload vorbereiten: { name, groesse } ergibt eine Adresse, an die der Browser die Datei schickt. */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null)
  const name = pruefeName(b?.name)
  if (!name) return NextResponse.json({ error: 'Erlaubt sind PDF, Word (.docx), JPG und PNG' }, { status: 400 })
  if (typeof b.groesse !== 'number' || b.groesse > MAX_DATEI) return NextResponse.json({ error: 'Die Datei ist größer als 10 MB' }, { status: 413 })
  try {
    return NextResponse.json({ url: await uploadAdresse(name) })
  } catch (err) {
    console.error('[jobs/unterlagen] POST:', err)
    return NextResponse.json({ error: 'Hochladen gerade nicht möglich' }, { status: 502 })
  }
}

export async function DELETE(req: NextRequest) {
  const b = await req.json().catch(() => null)
  const name = pruefeName(b?.name)
  if (!name) return NextResponse.json({ error: 'Datei fehlt' }, { status: 400 })
  try {
    await loescheUnterlage(name)
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[jobs/unterlagen] DELETE:', err)
    return NextResponse.json({ error: 'Datei konnte nicht gelöscht werden' }, { status: 502 })
  }
}
