import { readResume } from '@/lib/onboarding'
import { fileToText, MAX_UPLOAD_BYTES, UnreadableFileError } from '@/lib/onboarding/file-text'
import { HttpError, handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

/**
 * Read an uploaded resume (multipart field "file": PDF, .docx or .txt) or
 * pasted text (JSON { text }), and return the draft for the confirm screen.
 */
export const POST = handler(async (req: Request) => {
  let text = ''
  let wrapped = false
  if ((req.headers.get('content-type') || '').includes('multipart/form-data')) {
    const form = await req.formData().catch(() => null)
    const file = form?.get('file')
    if (!file || typeof file === 'string') throw new HttpError(400, 'Choose your resume file.')
    if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(413, 'That file is larger than 5 MB.')
    try {
      const r = await fileToText(Buffer.from(await file.arrayBuffer()), file.name)
      text = r.text
      wrapped = r.wrapped
    } catch (e) {
      if (e instanceof UnreadableFileError) throw new HttpError(422, e.message)
      throw e
    }
  } else {
    const body = (await req.json().catch(() => ({}))) as { text?: unknown }
    text = typeof body.text === 'string' ? body.text.slice(0, 40_000) : ''
  }
  if (text.replace(/\s/g, '').length < 80) throw new HttpError(422, 'There isn’t enough text here to read a resume from.')
  return json(await readResume(text, wrapped))
})
