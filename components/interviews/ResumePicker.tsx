'use client'

/**
 * Which resume the interviewer reads, as one compact row: a choice (your main
 * resume, a file from Settings → Resumes, a recent upload, or none when the
 * round allows it) and "Upload". Uploads take PDF, Word .docx or text up to
 * 5 MB, checked before and after uploading, with progress.
 *
 * The page owns the options (useResumeOptions) so it always knows the chosen
 * resume's name and can keep the choice valid.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { request } from '@/lib/api'

export interface ResumeOptions {
  main: { label: string; source: 'latex' | 'pdf'; updated_at: string | null } | null
  files: { id: string; name: string; original: string; size_kb: number; is_default: boolean }[]
  uploads: { ref: string; name: string; chars: number; at: string }[]
}

const TYPES = ['.pdf', '.docx', '.txt']
const MAX = 5 * 1024 * 1024

export function checkFile(f: { name: string; size: number }): string | null {
  const ext = f.name.includes('.') ? f.name.slice(f.name.lastIndexOf('.')).toLowerCase() : ''
  if (!TYPES.includes(ext)) return 'Choose a PDF, a Word (.docx) file or a plain-text file.'
  if (f.size === 0) return 'That file is empty.'
  if (f.size > MAX) return `That file is ${(f.size / 1024 / 1024).toFixed(1)} MB; the limit is 5 MB.`
  return null
}

export function useResumeOptions() {
  const [opts, setOpts] = useState<ResumeOptions | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reload = useCallback(async () => {
    try {
      const o = await request<ResumeOptions>('/api/interviews/resumes')
      setOpts(o)
      setError(null)
      return o
    } catch (e) {
      setError((e as Error).message)
      return null
    }
  }, [])
  useEffect(() => {
    void reload()
  }, [reload])
  return { opts, error, reload }
}

/** Every choice, in order: main, files, uploads, then none (when allowed). */
export function resumeChoices(o: ResumeOptions, required: boolean): { value: string; label: string; group: string }[] {
  return [
    ...(o.main ? [{ value: 'default', label: o.main.label, group: o.main.source === 'latex' ? 'Main resume' : 'Default file' }] : []),
    ...o.files.filter((f) => !(o.main?.source === 'pdf' && f.is_default)).map((f) => ({ value: `pdf:${f.id}`, label: f.name, group: 'Settings → Resumes' })),
    ...o.uploads.map((u) => ({ value: `upload:${u.ref}`, label: u.name, group: 'Uploaded for interviews' })),
    ...(!required ? [{ value: 'none', label: 'No resume (general questions)', group: '' }] : []),
  ]
}

/** A valid choice for these options: the current one if it still exists, else the best fallback. */
export function validResume(o: ResumeOptions, value: string, required: boolean): string {
  const list = resumeChoices(o, required)
  if (list.some((c) => c.value === value)) return value
  return list.find((c) => c.value !== 'none')?.value ?? (required ? '' : 'none')
}

export const resumeLabel = (o: ResumeOptions | null, value: string): string =>
  !o ? '' : value === 'none' ? 'None' : resumeChoices(o, false).find((c) => c.value === value)?.label ?? ''

export default function ResumePicker({ opts, loadError, onRetry, value, onChange, required, onUploaded }: {
  opts: ResumeOptions | null
  loadError: string | null
  onRetry: () => void
  value: string
  onChange: (value: string) => void
  required: boolean
  /** A new upload was read: refresh the options, then select it. */
  onUploaded: (value: string) => void
}) {
  const [keep, setKeep] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const upload = (file: File) => {
    const bad = checkFile(file)
    if (bad) {
      setMsg({ ok: false, text: bad })
      return
    }
    setMsg(null)
    const fd = new FormData()
    fd.append('file', file)
    if (keep) fd.append('keep', '1')
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/interviews/resumes')
    xhr.withCredentials = true
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100))
    xhr.onerror = () => {
      setProgress(null)
      setMsg({ ok: false, text: 'The upload failed. Check your connection and try again.' })
    }
    xhr.onload = () => {
      setProgress(null)
      let body: { ref?: string; name?: string; chars?: number; saved?: boolean; detail?: string } = {}
      try {
        body = JSON.parse(xhr.responseText)
      } catch {
        /* not JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.ref) {
        setMsg({ ok: true, text: `Read ${body.chars?.toLocaleString()} characters from ${body.name}.${body.saved ? ' Also saved to Settings → Resumes.' : ''}` })
        onUploaded(`upload:${body.ref}`)
      } else setMsg({ ok: false, text: body.detail || `The upload failed (${xhr.status}).` })
    }
    setProgress(0)
    xhr.send(fd)
  }

  if (loadError && !opts) {
    return <p className="ivs-msg bad" role="alert">Couldn’t load your resumes: {loadError} <button className="link-btn" onClick={onRetry}>Try again</button></p>
  }
  if (!opts) return <div className="skeleton" style={{ height: 40 }} />

  const list = resumeChoices(opts, required)
  const groups = [...new Set(list.map((c) => c.group))]
  return (
    <div className="ivs-resume">
      <div className="ivs-resume-row">
        {list.length ? (
          <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Resume the interviewer reads" disabled={progress !== null}>
            {groups.map((g) =>
              g ? (
                <optgroup key={g} label={g}>
                  {list.filter((c) => c.group === g).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </optgroup>
              ) : list.filter((c) => !c.group).map((c) => <option key={c.value} value={c.value}>{c.label}</option>),
            )}
          </select>
        ) : (
          <span className="ivs-resume-none">No resume yet{required ? ': this round needs one' : ''}.</span>
        )}
        <input ref={input} type="file" accept=".pdf,.docx,.txt" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }} />
        <button className="btn" onClick={() => input.current?.click()} disabled={progress !== null}>
          {progress !== null ? `Uploading ${progress}%` : 'Upload another'}
        </button>
      </div>
      <div className="ivs-resume-foot">
        <label className="ivs-keep">
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          <span>Also save uploads to my resumes</span>
        </label>
        <span className="ivs-fine">PDF, Word (.docx) or text, up to 5 MB</span>
      </div>
      {progress !== null && <div className="ivs-bar" role="progressbar" aria-label="Upload progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress}%` }} /></div>}
      {msg && <p className={`ivs-msg ${msg.ok ? 'ok' : 'bad'}`} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>}
    </div>
  )
}
