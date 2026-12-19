'use client'

/**
 * First run: upload a resume, confirm one screen, see jobs. Everything on the
 * confirm screen is read from the resume or suggested from it; the customer
 * only fixes what's wrong.
 */
import { useEffect, useRef, useState } from 'react'

import { useAuth } from '@/components/AuthProvider'
import BrandMark from '@/components/BrandMark'
import { markOnboarded } from '@/components/OnboardingGate'
import { ArrowRightIcon, CheckIcon, XIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { useToast } from '@/components/Toast'
import { request } from '@/lib/api'
import type { Draft } from '@/lib/onboarding'

type Step = 'upload' | 'reading' | 'confirm' | 'saving'

const SENIORITY: [string, string][] = [['intern', 'Internship'], ['new_grad', 'New grad'], ['junior', 'Junior'], ['mid', 'Mid-level'], ['senior', 'Senior']]

export default function WelcomePage() {
  const navigate = useNavigate()
  const toast = useToast()
  // The rest of the app sends new accounts here, so this is the only place they can sign out.
  const { user, logout } = useAuth()
  const [step, setStep] = useState<Step>('upload')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [paste, setPaste] = useState<string | null>(null)
  const [drag, setDrag] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Picks on the confirm screen.
  const [me, setMe] = useState({ name: '', email: '', phone: '', location: '' })
  const [roles, setRoles] = useState<string[]>([])
  const [roleInput, setRoleInput] = useState('')
  const [seniority, setSeniority] = useState<string[]>([])
  const [locations, setLocations] = useState<string[]>([])
  const [locInput, setLocInput] = useState('')
  const [remote, setRemote] = useState(true)
  const [picked, setPicked] = useState<Set<string>>(new Set())

  const load = (d: Draft) => {
    setDraft(d)
    setMe({ name: d.resume.name, email: d.resume.email, phone: d.resume.phone, location: d.resume.location })
    // The role picked on the landing page comes first.
    let wanted = ''
    try { wanted = window.sessionStorage.getItem('kadamly.role') ?? '' } catch {}
    setRoles(wanted && !d.suggestions.roles.some((r) => r.toLowerCase() === wanted.toLowerCase()) ? [wanted, ...d.suggestions.roles] : d.suggestions.roles)
    setSeniority(d.suggestions.seniority)
    setLocations(d.suggestions.locations)
    setPicked(new Set(d.suggestions.companies.slice(0, 8).map((c) => c.url)))
    setStep('confirm')
  }

  // A draft from an earlier visit picks up where it left off.
  useEffect(() => {
    request<{ needed: boolean; draft: Draft | null }>('/api/onboarding')
      .then((s) => {
        if (!s.needed) navigate('/jobs')
        else if (s.draft) load(s.draft)
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const read = async (body: FormData | string) => {
    setError(null)
    setStep('reading')
    try {
      const d = await request<Draft>('/api/onboarding/resume', typeof body === 'string'
        ? { method: 'POST', body: JSON.stringify({ text: body }) }
        : { method: 'POST', body, headers: {} })
      load(d)
    } catch (e) {
      setError((e as Error).message)
      setStep('upload')
    }
  }

  const onFile = (f: File | undefined | null) => {
    if (!f) return
    const fd = new FormData()
    fd.append('file', f)
    void read(fd)
  }

  const addChip = (v: string, list: string[], set: (x: string[]) => void, clear: () => void) => {
    const t = v.trim()
    if (t && !list.some((x) => x.toLowerCase() === t.toLowerCase())) set([...list, t])
    clear()
  }

  const finish = async () => {
    if (!draft) return
    if (!roles.length) {
      setError('Add at least one role you’re looking for.')
      return
    }
    setError(null)
    setStep('saving')
    try {
      const r = await request<{ companies: number }>('/api/onboarding/finish', {
        method: 'POST',
        body: JSON.stringify({
          ...me,
          roles,
          seniority,
          locations,
          remote_ok: remote,
          companies: draft.suggestions.companies.filter((c) => picked.has(c.url)),
        }),
      })
      markOnboarded()
      toast(r.companies ? `You’re set. Looking for jobs at ${r.companies} companies: new ones appear here in a few minutes.` : 'You’re set.', 'success')
      navigate('/jobs')
    } catch (e) {
      setError((e as Error).message)
      setStep('confirm')
    }
  }

  return (
    <main className="wel">
      <header className="wel-top">
        <div className="wel-brand"><BrandMark /> kadamly</div>
        {user && (
          <p className="wel-who">
            <span>Signed in as <b>{user.email}</b></span>
            <button type="button" className="link-btn wel-signout" onClick={() => void logout()}>Sign out</button>
          </p>
        )}
      </header>

      {(step === 'upload' || step === 'reading') && (
        <section className="wel-card wel-upload" aria-labelledby="wel-h">
          <h1 id="wel-h">Let’s start with your resume</h1>
          <p className="wel-lead">We read it to fill in your profile, suggest the roles to look for, and tailor it to each job. It takes about a minute.</p>

          {paste === null ? (
            <div
              className={`wel-drop ${drag ? 'over' : ''} ${step === 'reading' ? 'busy' : ''}`}
              onDragOver={(e) => {
                e.preventDefault()
                setDrag(true)
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDrag(false)
                onFile(e.dataTransfer.files?.[0])
              }}
            >
              {step === 'reading' ? (
                <>
                  <span className="wel-spin" aria-hidden="true" />
                  <b>Reading your resume…</b>
                  <small>Finding your experience, education and skills.</small>
                </>
              ) : (
                <>
                  <b>Drop your resume here</b>
                  <small>PDF or Word (.docx), up to 5 MB</small>
                  <button className="btn primary" onClick={() => fileRef.current?.click()}>Choose a file</button>
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                hidden
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </div>
          ) : (
            <div className="wel-paste">
              <label htmlFor="wel-paste">Paste the text of your resume</label>
              <textarea id="wel-paste" rows={12} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Name, contact details, experience, education, skills…" />
              <button className="btn primary" disabled={step === 'reading' || paste.trim().length < 80} onClick={() => void read(paste)}>
                {step === 'reading' ? 'Reading…' : 'Read my resume'}
              </button>
            </div>
          )}
          {error && <p className="wel-error" role="alert">{error}</p>}
          <button className="link-btn wel-alt" onClick={() => setPaste(paste === null ? '' : null)} disabled={step === 'reading'}>
            {paste === null ? 'No file handy? Paste the text instead' : 'Upload a file instead'}
          </button>
        </section>
      )}

      {(step === 'confirm' || step === 'saving') && draft && (
        <section className="wel-card wel-confirm" aria-labelledby="wel-c">
          <h1 id="wel-c">Check what we found</h1>
          <p className="wel-lead">
            We read {plural(draft.resume.experience.length, 'job')}, {plural(draft.resume.education.length, 'degree')} and {plural(draft.resume.skills.reduce((n, g) => n + g.items.length, 0), 'skill')}
            {draft.suggestions.years ? `, about ${draft.suggestions.years} years of experience` : ''}. Fix anything that’s off, then see your jobs.
          </p>

          <div className="wel-grid">
            <fieldset className="wel-block">
              <legend>You</legend>
              <Field label="Name" value={me.name} onChange={(v) => setMe({ ...me, name: v })} missing={!me.name} />
              <Field label="Email" type="email" value={me.email} onChange={(v) => setMe({ ...me, email: v })} missing={!me.email} />
              <Field label="Phone" type="tel" value={me.phone} onChange={(v) => setMe({ ...me, phone: v })} />
              <Field label="City" value={me.location} onChange={(v) => setMe({ ...me, location: v })} />
            </fieldset>

            <fieldset className="wel-block">
              <legend>What you’re looking for</legend>
              <span className="wel-label">Roles</span>
              <Chips items={roles} onRemove={(x) => setRoles(roles.filter((r) => r !== x))} />
              <input
                className="wel-chip-input"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addChip(roleInput, roles, setRoles, () => setRoleInput(''))
                  }
                }}
                placeholder="Add a role and press Enter"
                aria-label="Add a role"
              />
              <span className="wel-label">Level</span>
              <div className="wel-seg" role="group" aria-label="Level">
                {SENIORITY.map(([k, label]) => (
                  <button
                    key={k}
                    className={seniority.includes(k) ? 'on' : ''}
                    aria-pressed={seniority.includes(k)}
                    onClick={() => setSeniority(seniority.includes(k) ? seniority.filter((x) => x !== k) : [...seniority, k])}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="wel-label">Where</span>
              <Chips items={locations} onRemove={(x) => setLocations(locations.filter((r) => r !== x))} />
              <input
                className="wel-chip-input"
                value={locInput}
                onChange={(e) => setLocInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addChip(locInput, locations, setLocations, () => setLocInput(''))
                  }
                }}
                placeholder="Add a city and press Enter"
                aria-label="Add a city"
              />
              <label className="wel-check">
                <input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} />
                <span>Remote jobs too</span>
              </label>
            </fieldset>
          </div>

          <fieldset className="wel-block wel-companies">
            <legend>Companies to watch</legend>
            <p className="wel-hint">We check their careers pages every few hours. Add more any time on the Companies page.</p>
            <div className="wel-co-grid">
              {draft.suggestions.companies.map((c) => {
                const on = picked.has(c.url)
                return (
                  <button
                    key={c.url}
                    className={`wel-co ${on ? 'on' : ''}`}
                    aria-pressed={on}
                    onClick={() => {
                      const next = new Set(picked)
                      if (on) next.delete(c.url)
                      else next.add(c.url)
                      setPicked(next)
                    }}
                  >
                    <span className="wel-co-tick" aria-hidden="true">{on && <CheckIcon />}</span>
                    <span>
                      <b>{c.name}</b>
                      <small>{c.about}</small>
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          {error && <p className="wel-error" role="alert">{error}</p>}
          <div className="wel-actions">
            <button className="link-btn" onClick={() => setStep('upload')} disabled={step === 'saving'}>Use a different resume</button>
            <button className="btn primary wel-go" onClick={() => void finish()} disabled={step === 'saving'}>
              {step === 'saving' ? 'Setting things up…' : <>Show my jobs<ArrowRightIcon /></>}
            </button>
          </div>
        </section>
      )}
    </main>
  )
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

function Field({ label, value, onChange, type = 'text', missing = false }: { label: string; value: string; onChange: (v: string) => void; type?: string; missing?: boolean }) {
  return (
    <label className={`wel-field ${missing ? 'missing' : ''}`}>
      <span>{label}{missing && <em> · we couldn’t find this</em>}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

function Chips({ items, onRemove }: { items: string[]; onRemove: (x: string) => void }) {
  if (!items.length) return null
  return (
    <ul className="wel-chips">
      {items.map((x) => (
        <li key={x}>
          {x}
          <button onClick={() => onRemove(x)} aria-label={`Remove ${x}`}><XIcon /></button>
        </li>
      ))}
    </ul>
  )
}
