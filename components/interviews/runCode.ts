'use client'

/**
 * Run the candidate's code in the browser, off the main thread, so they can
 * test it during a coding round. JavaScript runs in a Web Worker; Python runs
 * on Pyodide (CPython compiled to WebAssembly), loaded from the CDN the first
 * time it's needed and kept for the rest of the call. A run that doesn't
 * finish in time is stopped by terminating its worker, so an infinite loop
 * can't hang the page. Code never leaves the browser to run.
 */

export type RunLang = 'Python' | 'JavaScript'
export const RUNNABLE: ReadonlySet<string> = new Set<RunLang>(['Python', 'JavaScript'])

export interface RunResult {
  ok: boolean
  /** What the program printed, then the error (if any). */
  output: string
  ms: number
}

const MAX_OUT = 3000
const RUN_MS = 8000
const LOAD_MS = 90_000
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'

const JS_WORKER = `
self.onmessage = (e) => {
  const out = [];
  let size = 0;
  const fmt = (v) => {
    if (typeof v === 'string') return v;
    try { return JSON.stringify(v); } catch { return String(v); }
  };
  const log = (...a) => {
    const line = a.map(fmt).join(' ');
    size += line.length;
    if (size > 20000) throw new Error('Too much output');
    out.push(line);
  };
  const con = { log, info: log, warn: log, error: log, debug: log, table: log };
  const done = (ok, error) => self.postMessage({ ok, out: out.join('\\n'), error });
  try {
    const r = new Function('console', e.data.code)(con);
    Promise.resolve(r).then(() => done(true), (err) => done(false, String((err && err.message) || err)));
  } catch (err) {
    done(false, (err && err.name ? err.name + ': ' : '') + String((err && err.message) || err));
  }
};
`

const PY_WORKER = `
importScripts('${PYODIDE}pyodide.js');
let py = null;
self.onmessage = async (e) => {
  if (!py) {
    try {
      py = await loadPyodide({ indexURL: '${PYODIDE}' });
    } catch (err) {
      self.postMessage({ ok: false, out: '', error: 'Python could not load: ' + String((err && err.message) || err) });
      return;
    }
  }
  self.postMessage({ loaded: true });
  const out = [];
  py.setStdout({ batched: (s) => out.push(s) });
  py.setStderr({ batched: (s) => out.push(s) });
  py.setStdin({ stdin: () => null });
  try {
    await py.runPythonAsync(e.data.code);
    self.postMessage({ ok: true, out: out.join('\\n') });
  } catch (err) {
    self.postMessage({ ok: false, out: out.join('\\n'), error: String((err && err.message) || err) });
  }
};
`

/** Keep the user's frames of a Python traceback, drop Pyodide's own. */
export function tidyError(lang: RunLang, error: string): string {
  if (lang !== 'Python') return error.trim()
  const lines = error.trim().split('\n')
  const first = lines.findIndex((l) => l.includes('File "<exec>"'))
  const kept = first >= 0 ? ['Traceback (most recent call last):', ...lines.slice(first)] : lines.slice(-8)
  return kept.join('\n')
}

export function clip(text: string, max = MAX_OUT): string {
  return text.length > max ? `${text.slice(0, max)}\n… (output cut at ${max} characters)` : text
}

const workers: Partial<Record<RunLang, Worker>> = {}
let pyLoaded = false

function workerFor(lang: RunLang): Worker {
  const have = workers[lang]
  if (have) return have
  const src = lang === 'Python' ? PY_WORKER : JS_WORKER
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
  const w = new Worker(url)
  URL.revokeObjectURL(url)
  workers[lang] = w
  return w
}

function kill(lang: RunLang) {
  workers[lang]?.terminate()
  delete workers[lang]
  if (lang === 'Python') pyLoaded = false
}

/** Whether running Python will need the one-time download first. */
export const pythonNeedsLoad = () => !pyLoaded

/** Run code; resolves with what it printed. Never rejects. */
export function runCode(lang: RunLang, code: string, onStatus?: (s: 'loading' | 'running') => void): Promise<RunResult> {
  let runStart = Date.now()
  return new Promise((resolve) => {
    let w: Worker
    try {
      w = workerFor(lang)
    } catch {
      resolve({ ok: false, output: 'This browser can’t run code here.', ms: 0 })
      return
    }
    let timer: ReturnType<typeof setTimeout>
    const finish = (r: RunResult) => {
      clearTimeout(timer)
      w.onmessage = null
      w.onerror = null
      resolve({ ...r, output: clip(r.output) })
    }
    const arm = (ms: number, why: string) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        kill(lang)
        finish({ ok: false, output: why, ms: Date.now() - runStart })
      }, ms)
    }
    const needsLoad = lang === 'Python' && !pyLoaded
    onStatus?.(needsLoad ? 'loading' : 'running')
    if (needsLoad) arm(LOAD_MS, 'Python took too long to load. Check your connection and try again.')
    else arm(RUN_MS, `Stopped after ${RUN_MS / 1000} seconds. Is there an infinite loop?`)
    w.onmessage = (e: MessageEvent<{ loaded?: boolean; ok?: boolean; out?: string; error?: string }>) => {
      const d = e.data
      if (d.loaded) {
        pyLoaded = true
        // Time the run itself, not the one-time download.
        runStart = Date.now()
        onStatus?.('running')
        arm(RUN_MS, `Stopped after ${RUN_MS / 1000} seconds. Is there an infinite loop?`)
        return
      }
      const out = [d.out ?? '', d.error ? tidyError(lang, d.error) : ''].filter(Boolean).join('\n')
      finish({ ok: Boolean(d.ok), output: out || (d.ok ? '(no output)' : 'It failed without an error message.'), ms: Date.now() - runStart })
    }
    w.onerror = (e) => {
      e.preventDefault()
      kill(lang)
      finish({ ok: false, output: e.message || 'The code could not run.', ms: Date.now() - runStart })
    }
    w.postMessage({ code })
  })
}
