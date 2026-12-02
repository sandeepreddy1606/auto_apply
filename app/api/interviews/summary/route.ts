/**
 * The dashboard's overview of your interviews: progress per round (from
 * scored interviews), the interview you can carry on with, today's allowance
 * (limit 0 = unlimited), and whether you asked to hear about 1:1 interviews.
 */
import { progressOf } from '@/lib/interviews'
import { allSummaries, dailyAllowance } from '@/lib/interviews/store'
import { handler, json } from '@/lib/server/http'
import { kvGet } from '@/lib/tasks/queue'

export const dynamic = 'force-dynamic'

export const GET = handler(async () => {
  const all = await allSummaries()
  // Carry on with: the newest interview still open (set up or in progress) from the last day.
  const open = all.find((s) => (s.status === 'live' || s.status === 'ready') && Date.now() - Date.parse(s.createdAt) < 24 * 3600_000) ?? null
  const allowance = await dailyAllowance()
  const waitlist = Boolean((await kvGet<{ at: string }>('interviews.waitlist_1on1'))?.value)
  return json({ progress: progressOf(all), open, total: all.length, allowance, waitlist })
})
