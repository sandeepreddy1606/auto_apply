/**
 * Resumes the interviewer can read, for the setup page.
 *
 *   GET   → { main, files, uploads }
 *   POST  multipart { file, keep? }: read an uploaded resume (PDF, .docx or
 *         .txt, up to 5 MB) for interviews; keep=1 also saves the file to
 *         Settings → Resumes. → { ref, name, chars, at, saved }
 */
import { resumeOptions, saveUpload } from '@/lib/interviews/resumes'
import { HttpError, handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export const GET = handler(async () => json(await resumeOptions()))

export const POST = handler(async (req: Request) => {
  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  if (!file || typeof file === 'string') throw new HttpError(400, 'Choose a resume file.', 'bad_file')
  return json(await saveUpload(file.name, Buffer.from(await file.arrayBuffer()), form?.get('keep') === '1'))
})
