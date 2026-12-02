/**
 * Apply to several jobs at once (Jobs → Shortlisted → "Apply to all"). Each
 * job gets its own application; a resume is prepared and the form filled in
 * the background, stopping before Submit. Body: { job_ids: number[], tailor?: boolean }.
 */
import { parseBatch, startBatch } from '@/lib/apply/batch'
import { detail, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

export const POST = handler(async (req: Request) => {
  const input = parseBatch(await readJson(req))
  if (typeof input === 'string') return detail(input, 400)
  return json({ results: await startBatch(input.jobIds, input.tailor) })
})
