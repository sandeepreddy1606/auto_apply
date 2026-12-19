import { setContactHandled } from '@/lib/server/contact'
import { HttpError, handler, intParam, json, readJson, requireOwner } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

/** Mark an enquiry handled (or not). Owner only. */
export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireOwner()
  const id = intParam((await ctx.params).id)
  const b = await readJson<Record<string, unknown>>(req)
  if (!(await setContactHandled(id, b.handled !== false))) throw new HttpError(404, 'That enquiry no longer exists.')
  return json({ ok: true })
})
