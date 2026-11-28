/**
 * Run per-user work for every account, each inside that user's context.
 * Used by startup jobs and the scheduler, which run outside any request.
 */
import { sql } from './db'
import { LOCAL_USER_ID, isMultiUser, runAs } from './tenant'

export async function allUserIds(): Promise<number[]> {
  const ids = (await sql.all('SELECT id FROM users ORDER BY id')).map((r) => Number(r.id))
  // The local app before its first sign-up still has the owner's data.
  if (!ids.length && !isMultiUser()) return [LOCAL_USER_ID]
  return ids
}

/** Call `fn` once per user, as that user. One user's failure doesn't stop the rest. */
export async function forEachUser(label: string, fn: (userId: number) => Promise<void>): Promise<void> {
  for (const id of await allUserIds()) {
    try {
      await runAs(id, () => fn(id))
    } catch (e) {
      console.warn(`[autoapply] ${label} failed for user ${id}:`, (e as Error).message)
    }
  }
}
