import { setupStatus } from '@/lib/setup/checks'
import { handler, json, requireOwner } from '@/lib/server/http'
import { queueStats } from '@/lib/tasks/queue'

export const dynamic = 'force-dynamic'

export const GET = handler(async () => {
  await requireOwner()
  return json({ ...(await setupStatus()), queue: await queueStats() })
})
