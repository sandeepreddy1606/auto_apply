/**
 * Locking a resume to an application — shared by "Use this resume" and
 * "Use a PDF instead". Allowed before the fill and after it (reviewing,
 * needs input, blocked, failed): the open form still holds the old file, so
 * its page is closed and the next fill uploads the new one, keeping your answers.
 */
import fs from 'node:fs'
import path from 'node:path'

import { sql } from '@/lib/server/db'
import { currentUserId } from '@/lib/server/tenant'
import { HttpError } from '@/lib/server/http'
import { createVersion, getDefaultBase, pdfPathFor, updateVersion } from '@/lib/resume/store'
import { pathFor } from '@/lib/server/resumes'
import { enqueue } from '@/lib/tasks/queue'
import type { ApplySession } from '@/lib/types'

import { setStatus } from './sessions'

const BUSY = ['filling', 'submitting', 'submitted', 'cancelled', 'unconfirmed']

export function assertCanChangeResume(s: ApplySession): void {
  if (BUSY.includes(s.status)) {
    throw new HttpError(409, s.status === 'unconfirmed'
      ? 'First tell us whether the last submit went through.'
      : `Can't change the resume while this application is ${s.status.replace('_', ' ')}.`)
  }
}

export async function lockVersion(s: ApplySession, versionId: number, data: Record<string, unknown> = {}): Promise<ApplySession> {
  assertCanChangeResume(s)
  const filledBefore = Boolean(s.fill_plan?.fields.length)
  // Exactly one locked version per application.
  await sql.run("UPDATE resume_versions SET status = 'draft' WHERE session_id = ? AND user_id = ? AND status = 'locked'", [s.id, currentUserId()])
  await updateVersion(versionId, { status: 'locked' })
  const next = await setStatus(s.id, 'resume_ready', { resume_version_id: versionId, error: null }, {
    type: 'resume.locked',
    actor: 'user',
    data: { version_id: versionId, ...data },
  })
  if (filledBefore) await enqueue('apply.cancel', { session_id: s.id })
  return next
}

/**
 * Attach a ready-made PDF from Settings → Resumes to an application and lock
 * it. Needs no LaTeX compiler. The file is copied, so later edits or deletes
 * in Settings → Resumes don't change what this application was sent with.
 */
export async function attachPdf(s: ApplySession, resumeId: string): Promise<ApplySession> {
  assertCanChangeResume(s)
  const src = resumeId ? pathFor(resumeId) : null
  if (!src) throw new HttpError(400, 'Pick one of your uploaded resumes (Settings → Resumes).')
  if (!/\.pdf$/i.test(src)) throw new HttpError(400, 'Only PDF resumes can be attached to applications.')
  const head = fs.readFileSync(src).subarray(0, 5).toString('latin1')
  if (head !== '%PDF-') throw new HttpError(400, 'That file isn’t a valid PDF.')
  const base = await getDefaultBase()
  const vid = await createVersion({
    base_id: base?.id ?? 0,
    job_id: s.job_id,
    session_id: s.id,
    latex: '',
    generated_by: 'upload',
    status: 'draft',
    hint: path.basename(src),
  })
  const dest = pdfPathFor(vid)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(src, dest)
  await updateVersion(vid, { pdf_path: dest, compile_log: { ok: true, errors: [] } })
  return lockVersion(s, vid, { uploaded_pdf: path.basename(src) })
}
