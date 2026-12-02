/** "Tell me when 1:1 interviews open": remembers that you asked (POST), or stops (DELETE). */
import { handler, json } from '@/lib/server/http'
import { kvSet } from '@/lib/tasks/queue'

export const dynamic = 'force-dynamic'

export const POST = handler(async () => {
  await kvSet('interviews.waitlist_1on1', { at: new Date().toISOString() })
  return json({ waitlist: true })
})

export const DELETE = handler(async () => {
  await kvSet('interviews.waitlist_1on1', null)
  return json({ waitlist: false })
})
