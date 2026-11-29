import { freeShare, loadStats } from '@/lib/llm/cascade'
import { providerStatus } from '@/lib/llm/provider'
import { isAdmin } from '@/lib/llm/public'
import { handler, json } from '@/lib/server/http'
import { loadServer } from '@/lib/server/settings'
import { kvGetSystem as kvGet } from '@/lib/tasks/queue'

export const dynamic = 'force-dynamic'

export const GET = handler(async () => {
  // Customers only learn whether the AI is ready, never which provider runs it.
  if (!isAdmin()) {
    const live = loadServer().ai.provider !== 'manual'
    return json({ provider: live ? 'live' : 'manual', ok: live, detail: '', version: null, calls_today: 0, last_test: null, cascade: { free: 0, ai: 0, share: 1 } })
  }
  const status = await providerStatus(false)
  const last = await kvGet<{ ok: boolean; detail: string }>('llm.last_test')
  const cascade = freeShare(await loadStats().catch(() => ({})))
  return json({ ...status, last_test: last ? { ...last.value, at: last.updated_at } : null, cascade })
})
