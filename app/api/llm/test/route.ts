import { providerStatus } from '@/lib/llm/provider'
import { isAdmin } from '@/lib/llm/public'
import { HttpError, handler, json } from '@/lib/server/http'
import { kvSetSystem as kvSet } from '@/lib/tasks/queue'

export const dynamic = 'force-dynamic'

/** A tiny real call to confirm the AI answers (owner only). */
export const POST = handler(async () => {
  if (!isAdmin()) throw new HttpError(403, 'Only the account owner can test the AI connection.')
  const status = await providerStatus(true)
  await kvSet('llm.last_test', { ok: status.ok, detail: status.detail })
  return json(status)
})
