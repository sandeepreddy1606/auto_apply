'use client'

/**
 * New accounts go to /welcome until they've uploaded a resume and confirmed
 * their setup. Accounts that already have a resume never see it.
 */
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'

import { useAuth } from '@/components/AuthProvider'
import { request } from '@/lib/api'

// Checked once per account per page load; finishing onboarding flips it without a
// reload. Keyed by account, so signing out and in as someone else (same tab) checks again.
let known: { userId: number; needed: boolean } | null = null

export function markOnboarded(): void {
  if (known) known = { ...known, needed: false }
}

export default function OnboardingGate() {
  const pathname = usePathname()
  const router = useRouter()
  const userId = useAuth().user?.id ?? null
  useEffect(() => {
    if (pathname === '/welcome' || userId == null) return
    let cancelled = false
    const go = (needed: boolean) => {
      if (needed && !cancelled) router.replace('/welcome')
    }
    if (known?.userId === userId) {
      go(known.needed)
      return
    }
    request<{ needed: boolean }>('/api/onboarding')
      .then((s) => {
        known = { userId, needed: s.needed }
        go(s.needed)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [pathname, router, userId])
  return null
}
