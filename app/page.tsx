/**
 * The home address. Signed out: the landing page, rendered on the server so
 * a first visit and search engines get it at once. Signed in: the Overview.
 * A stale cookie is settled on the client (HomeGate shows the landing page
 * once the session turns out to be gone).
 */
import type { Metadata } from 'next'
import { cookies } from 'next/headers'

import HomeGate from '@/components/landing/HomeGate'
import Landing from '@/components/landing/Landing'

export const metadata: Metadata = {
  title: 'Kadamly · Step by step to the offer',
  description:
    'Jobs from companies’ own career pages, a resume fitted to each one, applications you approve, AI mock interviews and DSA courses, in one place. Free to start; Pro is ₹399 a month.',
}

export default async function HomePage() {
  const signedIn = Boolean((await cookies()).get('aa_session')?.value)
  return signedIn ? <HomeGate /> : <Landing />
}
