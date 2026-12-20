'use client'

/** Pieces every stage of the topic workspace shares: the bottom bar and the progress line. */
import type { ReactNode } from 'react'

import { ArrowRightIcon, ChevronLeft } from '@/components/Icons'
import type { LearnSummary } from '@/components/learn/useLearn'
import type { CourseOutline, PublicTopic } from '@/lib/learn/public'
import type { StageId } from '@/lib/learn/stages'

export type Send = <T = Record<string, unknown>>(event: Record<string, unknown>) => Promise<T>

export interface StageProps {
  slug: string
  /** The course's outline (no lessons). */
  course: CourseOutline
  /** This topic, as sent to the learner (no answers, solutions or hidden tests). */
  t: PublicTopic
  s: LearnSummary | null
  send: Send
  /** Goes up by one each time the learner presses Hint in the top bar. */
  hint: number
  /** Open another stage (and, for Test it, a problem). */
  go: (stage: StageId | 'done' | 'intro', problem?: string) => void
  /** Record a stage's steps as finished. */
  complete: (stage: StageId) => Promise<unknown>
  done: (stage: StageId) => boolean
  /** The label of the stage before and after this one. */
  prev?: { id: StageId; label: string }
  next?: { id: StageId; label: string }
  leave: () => void
}

export function Foot({ back, text, next }: {
  back?: { label: string; onClick: () => void }
  text?: ReactNode
  next?: { label: string; onClick: () => void; disabled?: boolean; busy?: boolean }
}) {
  return (
    <footer className="tw-foot">
      {back ? <button className="tw-foot-back" onClick={back.onClick}><ChevronLeft />{back.label}</button> : <span />}
      <div className="tw-foot-text">{text}</div>
      {next ? (
        <button className="tw-foot-next" onClick={next.onClick} disabled={next.disabled || next.busy}>
          {next.busy ? 'Saving…' : next.label}<ArrowRightIcon />
        </button>
      ) : <span />}
    </footer>
  )
}

/** The thin bar under the top bar: how far through this stage you are. */
export function Line({ value }: { value: number }) {
  return <div className="tw-line" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>
}

export const show = (v: unknown) => JSON.stringify(v)?.replace(/,/g, ', ')

export const store = {
  get: (k: string) => {
    try {
      return window.localStorage.getItem(k)
    } catch {
      return null
    }
  },
  set: (k: string, v: string) => {
    try {
      window.localStorage.setItem(k, v)
    } catch {
      /* private mode: drafts are a convenience */
    }
  },
}

export const DIFF_LABEL: Record<string, string> = { beginner: 'Beginner', easy: 'Easy', medium: 'Medium', hard: 'Hard', advanced: 'Advanced' }
