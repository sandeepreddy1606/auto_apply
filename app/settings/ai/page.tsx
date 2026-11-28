'use client'

import { useEffect, useState } from 'react'

import PageHeader from '@/components/PageHeader'
import { Input, LoadError, SaveBar, useGuardedBack, useSection } from '@/components/settings/shared'
import { useToast } from '@/components/Toast'
import { career } from '@/lib/career-api'
import type { AiConfig } from '@/lib/types'

type Status = Awaited<ReturnType<typeof career.llmStatus>>

export default function AiPage() {
  const s = useSection<AiConfig & Record<string, unknown>>('ai', null)
  const back = useGuardedBack()
  const toast = useToast()
  const [status, setStatus] = useState<Status | null>(null)
  const [testing, setTesting] = useState(false)
  useEffect(() => {
    career.llmStatus().then(setStatus).catch(() => {})
  }, [])

  const test = async () => {
    setTesting(true)
    try {
      const r = await career.llmTest()
      setStatus((cur) => ({ ...(cur as Status), ...r, last_test: { ok: r.ok, detail: r.detail, at: new Date().toISOString() } }))
      toast(r.detail, r.ok ? 'success' : 'error')
    } catch (e) {
      toast((e as Error).message, 'error')
    } finally {
      setTesting(false)
    }
  }

  if (s.loadError) return (<><PageHeader title="AI" backTo="/settings" /><LoadError message={s.loadError} onRetry={s.load} /></>)
  if (!s.data) return (<><PageHeader title="AI" backTo="/settings" /><p className="muted">Loading…</p></>)
  const ai = s.data
  const api = ai.provider === 'anthropic-api'
  const usd = (n?: number) => `$${(n ?? 0).toFixed(n && n < 1 ? 3 : 2)}`

  return (
    <>
      <PageHeader title="AI" sub="Used to tailor resumes and draft answers to open questions" onBack={back} />
      <div className="settings-stack">
        <div className="card">
          <h3>Provider</h3>
          <div className="stack" style={{ gap: 10 }}>
            <label className="toggle">
              <input type="radio" name="prov" checked={api} onChange={() => s.set('provider')('anthropic-api')} />
              <span><b>Claude API</b>. For the hosted app. Haiku 5.5 answers most tasks, Sonnet 5.5 writes tailored resumes and interview debriefs. Billed per use against a daily budget. The key is read from the server’s <span className="mono">ANTHROPIC_API_KEY</span>, never stored here.</span>
            </label>
            <label className="toggle">
              <input type="radio" name="prov" checked={ai.provider === 'claude-code'} onChange={() => s.set('provider')('claude-code')} />
              <span><b>Claude Code (your Pro plan)</b>. Runs the local <span className="mono">claude</span> CLI with tools disabled. No API bill.</span>
            </label>
            <label className="toggle">
              <input type="radio" name="prov" checked={ai.provider === 'manual'} onChange={() => s.set('provider')('manual')} />
              <span><b>Manual</b>. The app shows the prompt; you paste Claude’s answer from claude.ai.</span>
            </label>
          </div>
          {status && (
            <div className={status.last_test?.ok ? 'ok-box' : 'warn-box'} style={{ marginTop: 14 }}>
              {status.last_test ? status.last_test.detail : status.detail}
              <div className="small muted" style={{ marginTop: 4 }}>
                {api
                  ? `Spent today: ${usd(status.spent_today_usd)} of ${usd(status.budget_usd)} · ${status.calls_today} calls`
                  : `${status.version ? `${status.version} · ` : ''}AI calls today: ${status.calls_today}/${ai.daily_cap}`}
                {status.cascade && status.cascade.free + status.cascade.ai > 0 && (
                  <> · {Math.round(status.cascade.share * 100)}% of answers needed no AI (last 30 days)</>
                )}
              </div>
            </div>
          )}
          <div className="row-actions">
            <button className="btn primary sm" disabled={testing || ai.provider === 'manual'} onClick={test}>{testing ? <span className="spin" /> : null} {api ? 'Test the API key' : 'Test sign-in'}</button>
          </div>
          <p className="muted small" style={{ marginTop: 10 }}>
            {api ? (
              <>Set <span className="mono">ANTHROPIC_API_KEY</span> and, optionally, <span className="mono">AI_DAILY_BUDGET_USD</span> (default 5) in the server’s environment, then restart. Also set a monthly spend limit in the Anthropic Console.</>
            ) : (
              <>Not signed in? Open a terminal, run <span className="mono">claude</span>, type <span className="mono">/login</span> and choose your Pro account. Your login token is never read or stored by this app.</>
            )}
          </p>
        </div>

        <div className="card">
          <h3>Options</h3>
          <div className="stack">
            {!api && <Input label="Model (blank = your Claude Code default; e.g. sonnet, opus)" value={ai.model} onChange={s.set('model')} placeholder="default" />}
            <Input label="Timeout per call (seconds)" value={ai.timeout_s} onChange={(v) => s.set('timeout_s')(v)} />
            {!api && <Input label="Daily call cap (protects your Pro limits)" value={ai.daily_cap} onChange={(v) => s.set('daily_cap')(v)} />}
            {!api && <Input label="Path to claude (only if it isn't found automatically)" value={ai.claude_path} onChange={s.set('claude_path')} placeholder="C:\Users\you\.local\bin\claude.exe" />}
            <label className="toggle">
              <input type="checkbox" checked={ai.fallback_manual} onChange={(e) => s.set('fallback_manual')(e.target.checked)} />
              <span>If the AI is unavailable or over its limit, switch to Manual instead of failing</span>
            </label>
          </div>
        </div>
        <button className="btn primary" style={{ padding: 15 }} disabled={s.saving || !s.dirty} onClick={s.save}>{s.saving ? 'Saving…' : s.dirty ? 'Save AI settings' : 'All changes saved'}</button>
      </div>
      <SaveBar dirty={s.dirty} saving={s.saving} errorCount={s.errorCount} onSave={s.save} onDiscard={s.discard} />
    </>
  )
}
