'use client'

/**
 * The interview in progress. Only one interview runs at a time, so while
 * there is one, setting up or starting another is blocked here: rejoin it,
 * or end it (its answers are kept and it can still be debriefed).
 */
import { useState } from 'react'

import { ArrowRightIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { KINDS } from '@/lib/interviews'
import type { SessionSummary } from '@/lib/interviews'

import { live } from './live'
import { KIND_ICON } from './parts'

/** The summary's `active` interview, with the time it would have left if rejoined now. */
export type ActiveInterview = SessionSummary & { leftMs: number }

export default function InProgress({ a, onEnded, variant = 'banner' }: {
  a: ActiveInterview
  /** It was ended: reload whatever depends on it. */
  onEnded: () => void
  /** banner: on a light page · ink: inside a dark panel */
  variant?: 'banner' | 'ink'
}) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const Icon = KIND_ICON[a.kind]
  const mins = Math.max(1, Math.ceil(a.leftMs / 60_000))

  const end = async () => {
    const kept = a.turns > 0 ? 'Your answers are kept, and you can still get the debrief.' : 'Nothing has been answered yet, so there is nothing to score.'
    if (!window.confirm(`End your ${KINDS[a.kind].label.toLowerCase()} interview now? ${kept}`)) return
    setBusy(true)
    setErr(null)
    try {
      await live.end(a.id)
      onEnded()
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className={`iv-active ${variant}`} role="status">
      <span className={`ivl-icon ${a.kind}`} aria-hidden="true"><Icon /></span>
      <span className="iv-active-main">
        <b>An interview is in progress</b>
        <small>
          {KINDS[a.kind].label} · {a.jobTitle || a.topic} · {a.turns} {a.turns === 1 ? 'answer' : 'answers'} · {mins} min left.
          {' '}Finish or end it before starting another.
        </small>
        {err && <small className="iv-active-err" role="alert">{err}</small>}
      </span>
      <span className="iv-active-actions">
        <button className="btn sm" onClick={() => void end()} disabled={busy}>{busy ? 'Ending…' : 'End it'}</button>
        <button className="btn primary sm" onClick={() => navigate(`/interviews/${a.id}`)} disabled={busy}>Rejoin<ArrowRightIcon /></button>
      </span>
    </div>
  )
}
