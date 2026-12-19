'use client'

/** With a session cookie: the Overview once the session is confirmed, the landing page if it isn't. */
import { Splash, useAuth } from '@/components/AuthProvider'
import OverviewPage from '@/components/overview/OverviewPage'

import Landing from './Landing'

export default function HomeGate() {
  const { status } = useAuth()
  if (!status) return <Splash offline={false} />
  return status.state === 'ready' ? <OverviewPage /> : <Landing />
}
