'use client'

/**
 * Course content for the browser, from /api/learn: course outlines (the map,
 * no lessons) and one topic at a time (no answers, solutions or hidden tests;
 * see lib/learn/public.ts). Each is fetched once per page load and shared by
 * every component that asks.
 */
import { useEffect, useState } from 'react'

import { request } from '@/lib/api'
import type { CourseOutline, PublicTopic } from '@/lib/learn/public'

export type { CourseOutline, PublicTopic }

const cache = new Map<string, Promise<unknown>>()

function load<T>(url: string): Promise<T> {
  let p = cache.get(url) as Promise<T> | undefined
  if (!p) {
    p = request<T>(url)
    // A failed load is tried again next time instead of being remembered.
    p.catch(() => cache.delete(url))
    cache.set(url, p)
  }
  return p
}

/** Something loaded from the server: the value, or why it isn't there. */
export interface Loaded<T> { data: T | null; error: string | null; missing: boolean }

function useLoad<T>(url: string | null): Loaded<T> {
  const [state, setState] = useState<Loaded<T> & { url: string | null }>({ url: null, data: null, error: null, missing: false })
  useEffect(() => {
    if (!url) return
    let live = true
    load<T>(url).then(
      (data) => live && setState({ url, data, error: null, missing: false }),
      (e: Error & { status?: number }) => live && setState({ url, data: null, error: e.message, missing: e.status === 404 }),
    )
    return () => {
      live = false
    }
  }, [url])
  // While a new url loads, don't show the previous one's data.
  return state.url === url ? state : { data: null, error: null, missing: false }
}

export const useCourses = () => {
  const r = useLoad<{ courses: CourseOutline[] }>('/api/learn/courses')
  return { courses: r.data?.courses ?? null, error: r.error }
}

export const useOutline = (slug: string) => useLoad<CourseOutline>(`/api/learn/${encodeURIComponent(slug)}/outline`)

export const useTopic = (slug: string, topic: string) =>
  useLoad<PublicTopic>(`/api/learn/${encodeURIComponent(slug)}/topics/${encodeURIComponent(topic)}`)

/** Every test's input for a problem (for Submit; the expected outputs stay on the server). */
export const testInputs = (slug: string, topic: string, problem: string) =>
  request<{ tests: { args: unknown[] }[] }>(`/api/learn/${encodeURIComponent(slug)}/topics/${encodeURIComponent(topic)}/problems/${encodeURIComponent(problem)}/tests`)

/** A problem's solutions. Opening them is recorded. */
export const solutionOf = <A>(slug: string, topic: string, problem: string) =>
  request<{ approaches: A[] }>(`/api/learn/${encodeURIComponent(slug)}/topics/${encodeURIComponent(topic)}/problems/${encodeURIComponent(problem)}/solution`, { method: 'POST', body: '{}' })

/** A design exercise's checklist. */
export const checklistOf = (slug: string, topic: string) =>
  request<{ checklist: string[] }>(`/api/learn/${encodeURIComponent(slug)}/topics/${encodeURIComponent(topic)}/checklist`, { method: 'POST', body: '{}' })
