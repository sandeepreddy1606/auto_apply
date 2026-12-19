'use client'

import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { ChevronRight } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import PageHeader from '@/components/PageHeader'
import { useAuth } from '@/components/AuthProvider'
import { ThemeSwitch } from '@/components/Theme'
import { profileCompleteness } from '@/components/settings/shared'
import { api } from '@/lib/api'
import { career } from '@/lib/career-api'
import type { Settings } from '@/lib/types'

/** One section: its name, and what it's set to right now. */
function Row({ title, sub, subClass, to }: { title: string; sub: ReactNode; subClass?: string; to: string }) {
  const navigate = useNavigate()
  return (
    <button className="hub-row" onClick={() => navigate(to)}>
      <span className="hub-text">
        <span className="hub-title">{title}</span>
        <span className={`hub-sub ${subClass || ''}`}>{sub}</span>
      </span>
      <ChevronRight style={{ width: 16, height: 16, color: 'var(--dim-2)', flexShrink: 0 }} />
    </button>
  )
}

export default function SettingsHubPage() {
  const { status } = useAuth()
  // The AI provider is the server's: only the owner manages it.
  const owner = status?.user?.role !== 'member'
  const [settings, setSettings] = useState<Settings | null>(null)
  const [health, setHealth] = useState<{ fail: number; warn: number } | null>(null)

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {})
    career
      .setup()
      .then((r) =>
        setHealth({
          fail: r.checks.filter((c) => c.status === 'fail').length,
          warn: r.checks.filter((c) => c.status === 'warn').length,
        }),
      )
      .catch(() => {})
  }, [])

  const healthSub = !health
    ? '…'
    : health.fail
      ? `${health.fail} item${health.fail > 1 ? 's' : ''} need attention`
      : health.warn
        ? 'Ready, with some suggestions'
        : 'All set'

  const p = settings?.profile
  const { filled, total } = profileCompleteness(p || {})
  const resumeList = settings?.resumes || []
  const resumeSub = !settings
    ? '…'
    : resumeList.length === 0
      ? 'No resumes uploaded'
      : `${resumeList.length} resume${resumeList.length > 1 ? 's' : ''}${
          resumeList.some((r) => r.is_default) ? ', default set' : ', no default chosen'
        }`
  const smtpReady = !!(settings?.smtp?.host && settings?.smtp?.username && settings?.smtp?.password)

  return (
    <>
      <PageHeader large title="Settings" />

      <div className="settings-hub">
        <section className="hub-group">
          <h2>Applying</h2>
          <div className="hub-list">
            {owner && (
              <Row
                to="/settings/setup"
                title="Setup and health"
                sub={healthSub}
                subClass={health?.fail ? 'warn-text' : health ? 'success-text' : ''}
              />
            )}
            <Row
              to="/settings/preferences"
              title="Job preferences"
              sub={
                settings
                  ? settings.job_prefs?.target_roles?.length
                    ? settings.job_prefs.target_roles.join(', ')
                    : 'No target roles yet'
                  : '…'
              }
              subClass={settings && !settings.job_prefs?.target_roles?.length ? 'warn-text' : ''}
            />
            <Row to="/settings/resume" title="Resume" sub="The LaTeX source, its issues, facts, skills and PDF" />
            <Row to="/settings/answers" title="Application answers" sub="Work authorization, notice, pay, EEO and learned answers" />
            {owner && (
              <Row
                to="/settings/ai"
                title="AI"
                sub={settings
                  ? settings.ai?.provider === 'manual' ? 'Manual copy and paste' : settings.ai?.provider === 'anthropic-api' ? 'Claude API, billed per use' : 'Claude Code, on your Pro plan'
                  : '…'}
              />
            )}
            <Row
              to="/settings/apply"
              title="Apply automation"
              sub={
                settings
                  ? `${settings.apply_automation?.headless ? 'Hidden' : 'Visible'} browser, up to ${settings.apply_automation?.daily_cap ?? 20} a day`
                  : '…'
              }
            />
          </div>
        </section>

        <section className="hub-group">
          <h2>You</h2>
          <div className="hub-list">
            <Row
              to="/settings/profile"
              title="Profile"
              sub={settings ? `${filled} of ${total} fields filled, used on application forms` : '…'}
              subClass={settings && filled < 7 ? 'warn-text' : ''}
            />
            <Row
              to="/settings/resumes"
              title="Resumes"
              sub={resumeSub}
              subClass={settings && resumeList.length > 0 && !resumeList.some((r) => r.is_default) ? 'warn-text' : ''}
            />
            <Row
              to="/settings/email"
              title="Email for password reset"
              sub={settings ? (smtpReady ? settings.smtp.username : 'Optional. Lets “Forgot password” email you a code') : '…'}
            />
            <Row to="/settings/security" title="Account and security" sub="Email, password, devices and signing out" />
            {owner && <Row to="/settings/enquiries" title="Company enquiries" sub="Messages from the “For companies” form on the landing page" />}
          </div>

          <h2 style={{ marginTop: 30 }}>Appearance</h2>
          <div className="hub-list">
            <div className="appearance-row">
              <span className="hub-text">
                <span className="hub-title">Theme</span>
                <span className="hub-sub">Follow your system, or always light or dark</span>
              </span>
              <ThemeSwitch />
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
