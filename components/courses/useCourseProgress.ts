'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { request } from '@/lib/api'
import { applyProgress, EMPTY_PROGRESS, localDay, normalizeProgress } from '@/lib/courses'
import type { CourseProgress, ProgressChange } from '@/lib/courses'

const ENDPOINT = '/api/courses/progress'

/**
 * Course progress with optimistic updates: the tick shows at once, and is
 * rolled back (with the error returned) if saving fails.
 */
export function useCourseProgress() {
  const [progress, setProgress] = useState<CourseProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const current = useRef<CourseProgress>(EMPTY_PROGRESS)

  useEffect(() => {
    let alive = true
    request<CourseProgress>(ENDPOINT)
      .then((p) => {
        if (!alive) return
        current.current = normalizeProgress(p)
        setProgress(current.current)
      })
      .catch((e) => {
        if (!alive) return
        setError((e as Error).message)
        setProgress(EMPTY_PROGRESS)
      })
    return () => {
      alive = false
    }
  }, [])

  const change = useCallback(async (input: ProgressChange): Promise<string | null> => {
    // Finished items are counted on the learner's own calendar day.
    const c: ProgressChange = input.kind === 'visit' ? input : { ...input, day: localDay() }
    const before = current.current
    const optimistic = applyProgress(before, c)
    if (typeof optimistic === 'string') return optimistic
    current.current = optimistic
    setProgress(optimistic)
    try {
      const saved = await request<CourseProgress>(ENDPOINT, { method: 'POST', body: JSON.stringify(c) })
      current.current = normalizeProgress(saved)
      setProgress(current.current)
      return null
    } catch (e) {
      current.current = before
      setProgress(before)
      return (e as Error).message
    }
  }, [])

  return { progress, error, change }
}

export const doneIn = (p: CourseProgress | null, course: string, kind: 'lessons' | 'problems'): Set<string> =>
  new Set(p?.[kind][course] ?? [])
