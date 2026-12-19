import { listContacts, TOPICS } from '@/lib/server/contact'
import { handler, json, requireOwner } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

/** Company enquiries from the landing page, newest first: the owner only. */
export const GET = handler(async () => {
  await requireOwner()
  return json({ requests: await listContacts(), topics: TOPICS })
})
