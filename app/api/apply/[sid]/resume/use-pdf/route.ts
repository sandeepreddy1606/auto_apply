import { assertCanChangeResume, attachPdf } from '@/lib/apply/relock'
import { getSession } from '@/lib/apply/sessions'
import { HttpError, handler, intParam, json, readJson } from '@/lib/server/http'
import { listResumes, pathFor } from '@/lib/server/resumes'

export const dynamic = 'force-dynamic'

/** PDFs from Settings → Resumes that can be attached as-is. */
export const GET = handler(async () => {
  const items = listResumes()
    .filter((r) => /\.pdf$/i.test(r.stored))
    .map((r) => ({ id: r.id, name: r.name || r.original, original: r.original, size_kb: r.size_kb, is_default: r.is_default, exists: Boolean(pathFor(r.id)) }))
  return json({ items })
})

/**
 * "Use a PDF instead": attach a ready-made PDF from Settings → Resumes to this
 * application. Needs no LaTeX compiler, so you can apply before installing MiKTeX.
 */
export const POST = handler(async (req: Request, ctx: { params: Promise<{ sid: string }> }) => {
  const sid = intParam((await ctx.params).sid)
  const s = await getSession(sid)
  if (!s) throw new HttpError(404, 'Application not found')
  assertCanChangeResume(s)
  const { resume_id } = await readJson<{ resume_id?: string }>(req)
  return json(await attachPdf(s, String(resume_id ?? '')))
})
