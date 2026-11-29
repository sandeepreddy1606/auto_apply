import { onboardingStatus } from '@/lib/onboarding'
import { handler, json } from '@/lib/server/http'

export const dynamic = 'force-dynamic'

/** Does this account still need setting up, and what has been read so far? */
export const GET = handler(async () => json(await onboardingStatus()))
