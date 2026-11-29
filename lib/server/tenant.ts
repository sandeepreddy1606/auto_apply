/**
 * Whose data is this? Every request and every worker task runs "as" one user;
 * the data layer reads the user from here and scopes every query to them.
 *
 * The context is carried by AsyncLocalStorage, so it follows awaits, timers
 * and streams started inside `runAs` without being passed around.
 *
 * Two modes:
 *   single-user (default, the local app): code that runs without a context
 *     (scripts, tests, the scheduler) acts for the owner, user LOCAL_USER_ID.
 *   multi-user (AUTO_APPLY_MULTI_USER=1, the hosted app): there is no default.
 *     Touching user data without a context is a bug and throws, so one
 *     customer can never silently read or write another's data.
 *
 * `runAsSystem` marks code that deliberately works across users (the
 * scheduler, maintenance). Inside it, user-scoped data access throws in both
 * modes; such code must pick a user with `runAs` for each piece of work.
 */
import { AsyncLocalStorage } from 'node:async_hooks'

interface Ctx {
  userId: number | null
}

const als = new AsyncLocalStorage<Ctx>()

/** The owner's id in single-user mode (the first account). */
export const LOCAL_USER_ID = 1

export const isMultiUser = (env: NodeJS.ProcessEnv = process.env): boolean => env.AUTO_APPLY_MULTI_USER === '1'

export function runAs<T>(userId: number, fn: () => T): T {
  if (!Number.isInteger(userId) || userId <= 0) throw new Error(`Invalid user id: ${userId}`)
  return als.run({ userId }, fn)
}

export function runAsSystem<T>(fn: () => T): T {
  return als.run({ userId: null }, fn)
}

export class NoUserError extends Error {
  constructor(message = 'This needs a signed-in user, but none is set for this work.') {
    super(message)
    this.name = 'NoUserError'
  }
}

/** The user this code is acting for. Throws when there is none (see the modes above). */
export function currentUserId(): number {
  const ctx = als.getStore()
  if (ctx) {
    if (ctx.userId == null) throw new NoUserError('System work touched user data without choosing a user (use runAs).')
    return ctx.userId
  }
  if (isMultiUser()) throw new NoUserError()
  return LOCAL_USER_ID
}

/** The user, or null when running as the system or with no context in multi-user mode. */
export function maybeUserId(): number | null {
  try {
    return currentUserId()
  } catch {
    return null
  }
}

/** The owner (the first account), or anyone on the local single-user app. */
export function isOwner(): boolean {
  if (!isMultiUser()) return true
  return maybeUserId() === LOCAL_USER_ID
}
