import { cleanFinish, finishOnboarding } from '@/lib/onboarding'
import { HttpError, handler, json, readJson } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

/** Confirm the draft: set up the resume, profile, preferences and companies. */
export const POST = handler(async (req: Request) => {
  try {
    return json(await finishOnboarding(cleanFinish(await readJson<Record<string, unknown>>(req))))
  } catch (e) {
    if (e instanceof HttpError) throw e
    throw new HttpError(400, (e as Error).message)
  }
})
