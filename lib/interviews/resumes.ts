/**
 * Which resume the interviewer reads. Three sources, chosen on the setup page:
 *
 *   default       your main resume (the LaTeX one), or your default PDF if
 *                 there's no LaTeX resume
 *   pdf:<id>      a file from Settings → Resumes (read as text)
 *   upload:<ref>  a file uploaded on the setup page for interviews only; kept
 *                 (as text) for a week, the five most recent per user. "Also
 *                 save to my resumes" adds the file itself to Settings → Resumes.
 *
 * Uploads are checked for type (PDF, Word .docx, plain text) and size (5 MB),
 * and must contain readable text. Server only.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import { fileToText, MAX_UPLOAD_BYTES, UnreadableFileError } from '@/lib/onboarding/file-text'
import { getDefaultBase } from '@/lib/resume/store'
import { HttpError } from '@/lib/server/http'
import { addResume, listResumes, pathFor } from '@/lib/server/resumes'
import { kvGet, kvSet } from '@/lib/tasks/queue'

const KEY = 'interviews.resume_uploads'
const KEEP = 5
const TTL_MS = 7 * 86_400_000
const MAX_TEXT = 12_000

export const UPLOAD_TYPES = ['.pdf', '.docx', '.txt']

interface Upload { ref: string; name: string; text: string; chars: number; at: string }

async function uploads(): Promise<Upload[]> {
  const all = (await kvGet<Upload[]>(KEY))?.value
  const now = Date.now()
  return Array.isArray(all) ? all.filter((u) => u && typeof u.ref === 'string' && now - Date.parse(u.at) < TTL_MS) : []
}

export interface ResumeOptions {
  /** Your main resume, if you have one. */
  main: { label: string; source: 'latex' | 'pdf'; updated_at: string | null } | null
  /** Files in Settings → Resumes that can be read. */
  files: { id: string; name: string; original: string; size_kb: number; is_default: boolean }[]
  /** Uploaded on the setup page recently. */
  uploads: { ref: string; name: string; chars: number; at: string }[]
}

const readable = (stored: string) => UPLOAD_TYPES.includes(path.extname(stored).toLowerCase())

export async function resumeOptions(): Promise<ResumeOptions> {
  const base = await getDefaultBase().catch(() => null)
  const files = listResumes().filter((r) => readable(r.stored) && Boolean(pathFor(r.id)))
  const defPdf = files.find((r) => r.is_default) ?? null
  return {
    main: base
      ? { label: base.name || 'Your main resume', source: 'latex', updated_at: base.updated_at ?? null }
      : defPdf
        ? { label: defPdf.name || defPdf.original, source: 'pdf', updated_at: defPdf.added_at ?? null }
        : null,
    files: files.map((r) => ({ id: r.id, name: r.name || r.original, original: r.original, size_kb: r.size_kb, is_default: r.is_default })),
    uploads: (await uploads()).map(({ ref, name, chars, at }) => ({ ref, name, chars, at })),
  }
}

/** The text of a chosen resume ('pdf:<id>', 'pdf:default' or 'upload:<ref>'). */
export async function resumeText(choice: string): Promise<{ text: string; label: string } | null> {
  if (choice.startsWith('upload:')) {
    const u = (await uploads()).find((x) => x.ref === choice.slice(7))
    if (!u) throw new HttpError(400, 'That uploaded resume has expired. Upload it again.', 'resume_gone')
    return { text: u.text, label: u.name }
  }
  if (choice.startsWith('pdf:')) {
    const id = choice.slice(4)
    const files = listResumes().filter((r) => readable(r.stored))
    const meta = id === 'default' ? files.find((r) => r.is_default) : files.find((r) => r.id === id)
    const p = meta ? pathFor(meta.id) : null
    if (!meta || !p) {
      if (id === 'default') return null
      throw new HttpError(400, 'That resume file is no longer in Settings → Resumes.', 'resume_gone')
    }
    try {
      const r = await fileToText(fs.readFileSync(p), meta.stored)
      return { text: tidy(r.text), label: meta.name || meta.original }
    } catch (e) {
      if (e instanceof UnreadableFileError) throw new HttpError(422, `${meta.name || meta.original}: ${e.message}`, 'resume_unreadable')
      throw e
    }
  }
  return null
}

const tidy = (t: string) => t.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_TEXT)

/** Check an upload before reading it. Returns an error message, or null. */
export function checkUpload(name: string, size: number): string | null {
  const ext = path.extname(name || '').toLowerCase()
  if (!UPLOAD_TYPES.includes(ext)) return 'Upload a PDF, a Word (.docx) file or a plain-text file.'
  if (size <= 0) return 'That file is empty.'
  if (size > MAX_UPLOAD_BYTES) return 'That file is larger than 5 MB.'
  return null
}

/** Read an uploaded resume and keep its text for interviews; optionally save the file to Settings → Resumes too. */
export async function saveUpload(name: string, buf: Buffer, keep: boolean): Promise<{ ref: string; name: string; chars: number; at: string; saved: boolean }> {
  const bad = checkUpload(name, buf.length)
  if (bad) throw new HttpError(bad.includes('5 MB') ? 413 : 400, bad, 'bad_file')
  let text: string
  try {
    text = tidy((await fileToText(buf, name)).text)
  } catch (e) {
    if (e instanceof UnreadableFileError) throw new HttpError(422, e.message, 'resume_unreadable')
    throw e
  }
  if (text.replace(/\s/g, '').length < 80) throw new HttpError(422, 'There isn’t enough text in that file to read a resume from.', 'resume_unreadable')
  const u: Upload = { ref: crypto.randomBytes(8).toString('hex'), name: path.basename(name).slice(0, 120), text, chars: text.length, at: new Date().toISOString() }
  await kvSet(KEY, [u, ...(await uploads())].slice(0, KEEP))
  let saved = false
  if (keep) {
    try {
      addResume(name, buf, path.basename(name, path.extname(name)))
      saved = true
    } catch {
      /* the interview still uses it; only the copy in Settings failed */
    }
  }
  return { ref: u.ref, name: u.name, chars: u.chars, at: u.at, saved }
}
