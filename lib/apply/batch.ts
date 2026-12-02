/**
 * Apply to several jobs at once: each gets its own application, a resume is
 * prepared and locked for it (AI-tailored, or your base resume, or your PDF),
 * and the form is filled, stopping before Submit like a single application.
 * Nothing is sent without you: each one waits under Applications → Needs you.
 *
 * startBatch runs in the web request (fast: creates the applications and
 * queues the work); prepareForBatch runs in the worker for each one.
 */
import { fetchAndStoreJd } from '@/lib/jobs/jd'
import { getJob } from '@/lib/jobs/store'
import { compileVersion, runTailor } from '@/lib/resume/tailor'
import { createVersion, getDefaultBase, getVersion, listVersionsForSession } from '@/lib/resume/store'
import { HttpError } from '@/lib/server/http'
import { listResumes, pathFor } from '@/lib/server/resumes'
import { enqueue } from '@/lib/tasks/queue'

import { attachPdf, lockVersion } from './relock'
import { addEvent, getSession, setStatus } from './sessions'
import { canFill, canGenerate, canLock, startSession } from './start'

export const MAX_BATCH = 15

export interface BatchResult {
  job_id: number
  session_id: number | null
  /** started: queued now; open: an application already exists; skipped: couldn't start. */
  outcome: 'started' | 'open' | 'skipped'
  note: string | null
}

/** Check the request: unique positive job ids, at most MAX_BATCH. */
export function parseBatch(b: Record<string, unknown>): { jobIds: number[]; tailor: boolean } | string {
  const raw = Array.isArray(b.job_ids) ? b.job_ids : []
  const jobIds = [...new Set(raw.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
  if (!jobIds.length) return 'Pick at least one job.'
  if (jobIds.length > MAX_BATCH) return `Up to ${MAX_BATCH} jobs at a time.`
  return { jobIds, tailor: b.tailor === true }
}

export async function startBatch(jobIds: number[], tailor: boolean): Promise<BatchResult[]> {
  const out: BatchResult[] = []
  for (const jobId of jobIds) {
    try {
      const r = await startSession(jobId)
      if (r.existing) {
        out.push({ job_id: jobId, session_id: r.session_id, outcome: 'open', note: r.warnings[0] ?? 'Already has an application.' })
        continue
      }
      await addEvent(r.session_id, 'batch.queued', 'user', { tailor })
      await enqueue('resume.prepare', { session_id: r.session_id, tailor }, { lane: tailor ? 'llm' : 'default', dedupeKey: `prepare:${r.session_id}`, maxAttempts: 1 })
      out.push({ job_id: jobId, session_id: r.session_id, outcome: 'started', note: r.warnings[0] ?? null })
    } catch (e) {
      const msg = (e as Error).message
      out.push({ job_id: jobId, session_id: null, outcome: 'skipped', note: msg })
      // The daily limit stops the rest too.
      if (e instanceof HttpError && e.status === 429) {
        for (const rest of jobIds.slice(jobIds.indexOf(jobId) + 1)) out.push({ job_id: rest, session_id: null, outcome: 'skipped', note: msg })
        break
      }
    }
  }
  return out
}

/** The PDF to fall back on: your default resume upload, else your newest PDF. */
function fallbackPdf(): string | null {
  const pdfs = listResumes().filter((r) => /\.pdf$/i.test(r.stored) && Boolean(pathFor(r.id)))
  return (pdfs.find((r) => r.is_default) ?? pdfs[0])?.id ?? null
}

/**
 * Worker: pick and lock a resume for one batch application, then queue its
 * fill. On anything it can't decide, it stops with a message saying what to
 * pick, rather than guessing.
 */
export async function prepareForBatch(sessionId: number, tailor: boolean): Promise<void> {
  const s = await getSession(sessionId)
  if (!s || s.status !== 'created') return // you started on it yourself meanwhile
  const notes: string[] = []
  let versionId: number | null = null

  if (tailor) {
    const gate = await canGenerate()
    if (!gate.ok) notes.push(`Not tailored: ${gate.reason}`)
    else {
      const base = (await getDefaultBase())!
      const vid = await createVersion({ base_id: base.id, job_id: s.job_id, session_id: sessionId, latex: base.latex, generated_by: 'llm', status: 'generating', hint: null })
      await setStatus(sessionId, 'resume_drafting', {}, { type: 'resume.generate', actor: 'system', data: { version_id: vid, batch: true } })
      try {
        // Tailoring to a bare title wastes a call: fetch the description first.
        const job = await getJob(s.job_id)
        if (job && !job.description_text) await fetchAndStoreJd(job.id).catch(() => {})
        const r = await runTailor(vid)
        const v = await getVersion(vid)
        if (r.status === 'draft' && v?.compile_log?.ok && (await canLock(vid)).ok) versionId = vid
        else notes.push('The tailored resume needs a look, so your base resume was used.')
      } catch (e) {
        notes.push(`Not tailored: ${(e as Error).message.split('\n')[0].slice(0, 160)}`)
      }
    }
  }

  if (!versionId) {
    const baseCopy = (await listVersionsForSession(sessionId)).find((v) => v.generated_by === 'base')
    if (baseCopy) {
      try {
        if (!baseCopy.compile_log?.ok) await compileVersion(baseCopy.id)
        const gate = await canLock(baseCopy.id)
        if (gate.ok) versionId = baseCopy.id
        else notes.push(`Base resume not used: ${gate.reason}`)
      } catch (e) {
        notes.push(`Base resume not used: ${(e as Error).message.split('\n')[0].slice(0, 160)}`)
      }
    }
  }

  const fresh = (await getSession(sessionId))!
  try {
    if (versionId) await lockVersion(fresh, versionId, { batch: true })
    else {
      const pdf = fallbackPdf()
      if (!pdf) throw new Error('No resume could be prepared automatically.')
      await attachPdf(fresh, pdf)
    }
  } catch (e) {
    const why = [...notes, (e as Error).message].join(' ')
    await setStatus(sessionId, 'failed', { error: `${why} Open this application to choose a resume, then fill it.` })
    return
  }
  if (notes.length) await addEvent(sessionId, 'batch.note', 'system', { notes })

  const ready = (await getSession(sessionId))!
  const gate = await canFill(ready)
  if (!gate.ok) {
    await setStatus(sessionId, 'failed', { error: `The resume is ready, but the form can’t be filled yet: ${gate.reason}` })
    return
  }
  const task = await enqueue('apply.fill', { session_id: sessionId }, { dedupeKey: `fill:${sessionId}` })
  await addEvent(sessionId, 'fill.queued', 'system', { task_id: task, batch: true })
}
