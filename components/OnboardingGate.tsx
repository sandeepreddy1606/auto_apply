'use client'

/**
 * New accounts go to /welcome until they've uploaded a resume and confirmed
 * their setup. Accounts that already have a resume never see it.
 */
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'

import { request } from '@/lib/api'

// Checked once per page load; finishing onboarding flips it without a reload.
let known: boolean | null = null

export function markOnboarded(): void {
  known = false
}

export default function OnboardingGate() {
  const pathname = usePathname()
  const router = useRouter()
  useEffect(() => {
    if (pathname === '/welcome') return
    let cancelled = false
    const go = (needed: boolean) => {
      if (needed && !cancelled) router.replace('/welcome')
    }
    if (known !== null) {
      go(known)
      return
    }
    request<{ needed: boolean }>('/api/onboarding')
      .then((s) => {
        known = s.needed
        go(s.needed)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [pathname, router])
  return null
}
