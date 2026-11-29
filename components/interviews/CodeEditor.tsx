'use client'

/**
 * The interview's code editor: line numbers, auto-indent, Tab / Shift+Tab,
 * and Run (Python and JavaScript run in the browser; the output goes to the
 * interviewer with your answer). Ctrl+Enter runs.
 */
import { useRef, useState } from 'react'

import { RUNNABLE, pythonNeedsLoad, runCode } from '@/components/interviews/runCode'
import type { RunLang, RunResult } from '@/components/interviews/runCode'

export const LANGS = ['Python', 'JavaScript', 'Java', 'C++', 'Go'] as const
export type Lang = (typeof LANGS)[number]

const INDENT = '    '

export interface LastRun { code: string; lang: Lang; result: RunResult }

export default function CodeEditor({ code, setCode, lang, setLang, lastRun, onRan, placeholder }: {
  code: string
  setCode: (v: string) => void
  lang: Lang
  setLang: (l: Lang) => void
  lastRun: LastRun | null
  onRan: (r: LastRun) => void
  placeholder: string
}) {
  const ta = useRef<HTMLTextAreaElement>(null)
  const gutter = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<null | 'loading' | 'running'>(null)
  const lines = Math.max(1, code.split('\n').length)
  const runnable = RUNNABLE.has(lang)

  /** Replace the selection [a, b) with text and put the caret at a + caret. */
  const splice = (el: HTMLTextAreaElement, a: number, b: number, text: string, caret = text.length) => {
    const next = `${code.slice(0, a)}${text}${code.slice(b)}`
    setCode(next)
    requestAnimationFrame(() => el.setSelectionRange(a + caret, a + caret))
  }

  const run = async () => {
    if (!runnable || status || !code.trim()) return
    const snapshot = code
    const result = await runCode(lang as RunLang, snapshot, setStatus)
    setStatus(null)
    onRan({ code: snapshot, lang, result })
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget
    const a = el.selectionStart
    const b = el.selectionEnd
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      void run()
      return
    }
    if (e.key === 'Tab' && !e.shiftKey && a === b) {
      e.preventDefault()
      splice(el, a, b, INDENT)
      return
    }
    if (e.key === 'Tab' && e.shiftKey) {
      // Dedent the current line by one level.
      e.preventDefault()
      const lineStart = code.lastIndexOf('\n', a - 1) + 1
      const lead = /^ {1,4}/.exec(code.slice(lineStart))?.[0].length ?? 0
      if (!lead) return
      setCode(`${code.slice(0, lineStart)}${code.slice(lineStart + lead)}`)
      requestAnimationFrame(() => el.setSelectionRange(Math.max(lineStart, a - lead), Math.max(lineStart, b - lead)))
      return
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey && a === b) {
      // Keep the indentation, one level deeper after an opening line.
      e.preventDefault()
      const lineStart = code.lastIndexOf('\n', a - 1) + 1
      const line = code.slice(lineStart, a)
      const lead = /^\s*/.exec(line)?.[0] ?? ''
      const opens = /[:{([]\s*$/.test(line)
      splice(el, a, b, `\n${lead}${opens ? INDENT : ''}`)
    }
  }

  const fresh = lastRun && lastRun.code === code && lastRun.lang === lang
  return (
    <section className="vr-editor" aria-label="Code editor">
      <div className="vr-ed-bar">
        <h2>Your code</h2>
        <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label="Language">
          {LANGS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <button
          className="vr-btn sm run"
          onClick={() => void run()}
          disabled={!runnable || !!status || !code.trim()}
          title={runnable ? 'Run your code (Ctrl + Enter)' : `${lang} can’t run in the browser. Talk through a test case instead.`}
        >
          {status === 'loading' ? 'Loading Python…' : status === 'running' ? 'Running…' : '▶ Run'}
        </button>
      </div>
      <div className="vr-code">
        <div className="vr-gutter" ref={gutter} aria-hidden="true">
          {Array.from({ length: lines }, (_, i) => <span key={i}>{i + 1}</span>)}
        </div>
        <textarea
          ref={ta}
          value={code}
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={onKeyDown}
          onScroll={(e) => {
            if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop
          }}
          placeholder={placeholder}
          aria-label="Your code"
        />
      </div>
      {status === 'loading' && pythonNeedsLoad() && <p className="vr-out-note">Loading Python for the first run (about 10 MB, once per call)…</p>}
      {lastRun && lastRun.lang === lang && (
        <div className={`vr-out ${lastRun.result.ok ? 'ok' : 'err'}`} aria-live="polite">
          <div className="vr-out-head">
            <b>{lastRun.result.ok ? 'Output' : 'Error'}</b>
            <small>{fresh ? `${lastRun.result.ms} ms · sent with your next answer` : 'from an earlier version: run again'}</small>
          </div>
          <pre>{lastRun.result.output}</pre>
        </div>
      )}
    </section>
  )
}
