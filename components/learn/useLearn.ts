'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { request } from '@/lib/api'
import { localDay } from '@/lib/courses'
import type { LearnSummary } from '@/lib/learn/store'

export type { LearnSummary }

/** The learner's state in a course, and a way to record what they do. */
export function useLearn(course: string) {
  const [summary, setSummary] = useState<LearnSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setSummary(await request<LearnSummary>(`/api/learn/${course}?today=${localDay()}`))
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [course])

  useEffect(() => {
    void reload()
  }, [reload])

  /** Record an event; the summary refreshes afterwards. Returns the server's answer (quiz grading, mastery). */
  const send = useCallback(async <T = Record<string, unknown>>(event: Record<string, unknown>): Promise<T> => {
    const r = await request<T>(`/api/learn/${course}/events`, { method: 'POST', body: JSON.stringify({ day: localDay(), ...event }) })
    void reload()
    return r
  }, [course, reload])

  return { summary, error, reload, send }
}

const IDLE_MS = 120_000
const FLUSH_MS = 60_000

/**
 * Time spent learning: counted only while the page is visible and the learner
 * did something (typed, clicked, scrolled) in the last two minutes; sent once
 * a minute and when they leave.
 */
export function useActiveTime(course: string) {
  const last = useRef(Date.now())
  const acc = useRef(0)
  const tick = useRef(Date.now())
  useEffect(() => {
    const touch = () => {
      last.current = Date.now()
    }
    const flush = (keepalive = false) => {
      const ms = Math.round(acc.current)
      if (ms < 5000) return
      acc.current = 0
      void fetch(`/api/learn/${course}/events`, {
        method: 'POST', credentials: 'same-origin', keepalive,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'active', ms, day: localDay() }),
      }).catch(() => {})
    }
    const step = setInterval(() => {
      const now = Date.now()
      if (!document.hidden && now - last.current < IDLE_MS) acc.current += now - tick.current
      tick.current = now
    }, 5000)
    const send = setInterval(() => flush(), FLUSH_MS)
    const hide = () => {
      if (document.hidden) flush(true)
    }
    for (const ev of ['keydown', 'pointerdown', 'scroll', 'wheel']) window.addEventListener(ev, touch, { passive: true })
    document.addEventListener('visibilitychange', hide)
    return () => {
      clearInterval(step)
      clearInterval(send)
      flush(true)
      for (const ev of ['keydown', 'pointerdown', 'scroll', 'wheel']) window.removeEventListener(ev, touch)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [course])
}
