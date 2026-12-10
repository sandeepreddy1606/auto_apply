'use client'

/**
 * Running Java from the course pages, on one of two runners:
 *
 *   browser   javac + TeaVM in a Web Worker (public/teavm/java-worker.mjs).
 *             Free, instant to reach, and nothing leaves the browser. It can't
 *             do everything Java can (no Scanner; some runtime errors stop the
 *             program instead of being catchable), so lessons that need those
 *             use the JDK.
 *   jdk       a real JDK through /api/learn/run: the owner's own computer on a
 *             single-user install, or the isolated sandbox server when hosted.
 *
 * The time limit counts from when the program starts running, not while it
 * compiles. A run that goes over is stopped by ending its worker.
 */
import type { RunOutput } from '@/lib/learn/harness'

export interface Job {
  source: string
  fileName: string
  mainClass: string
  stdin?: string
}

export interface RunResult extends RunOutput {
  runner: 'browser' | 'jdk'
  ms: number
}

const WORKER_URL = '/teavm/java-worker.mjs'
const COMPILE_GUARD_MS = 90_000

/** Does this browser have what the in-browser Java needs (WebAssembly GC and exceptions)? */
export function browserJavaSupported(): boolean {
  try {
    const W = WebAssembly as typeof WebAssembly & { Tag?: unknown }
    if (typeof W.Tag === 'undefined') return false
    // A one-type module declaring a GC struct: valid only where WebAssembly GC is supported.
    return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 95, 1, 127, 0]))
  } catch {
    return false
  }
}

type Pending = { resolve: (r: RunResult) => void; timer: ReturnType<typeof setTimeout> | null; limitMs: number; t0: number }

class BrowserRunner {
  private worker: Worker | null = null
  private seq = 0
  private pending = new Map<number, Pending>()
  /** Runs one at a time, in order. */
  private chain: Promise<unknown> = Promise.resolve()

  private ensure(): Worker {
    if (this.worker) return this.worker
    const w = new Worker(WORKER_URL, { type: 'module' })
    w.onmessage = (e: MessageEvent) => this.onMessage(e.data)
    w.onerror = (e) => {
      for (const [id, p] of this.pending) {
        if (p.timer) clearTimeout(p.timer)
        p.resolve({ runner: 'browser', stdout: '', crashed: `The Java runner couldn’t start: ${e.message || 'unknown error'}`, ms: performance.now() - p.t0 })
        this.pending.delete(id)
      }
      this.reset()
    }
    this.worker = w
    return w
  }

  private reset() {
    this.worker?.terminate()
    this.worker = null
  }

  private onMessage(d: { id: number; phase?: string; done?: boolean; stdout?: string; compileErrors?: { line: number; message: string }[]; crashed?: string; buildFailed?: boolean }) {
    const p = this.pending.get(d.id)
    if (!p) return
    if (d.phase === 'running') {
      if (p.timer) clearTimeout(p.timer)
      p.timer = setTimeout(() => {
        // Over the limit: end the worker (the only way to stop a running program) and start a fresh one next time.
        this.pending.delete(d.id)
        this.reset()
        p.resolve({ runner: 'browser', stdout: '', timedOut: true, ms: performance.now() - p.t0 })
      }, p.limitMs)
      return
    }
    if (!d.done) return
    if (p.timer) clearTimeout(p.timer)
    this.pending.delete(d.id)
    p.resolve({ runner: 'browser', stdout: d.stdout ?? '', compileErrors: d.compileErrors, crashed: d.crashed, buildFailed: d.buildFailed, ms: performance.now() - p.t0 })
  }

  /** Load the compiler now, so the first Run is quick. */
  warm(): void {
    if (this.worker) return
    const id = ++this.seq
    this.pending.set(id, { resolve: () => {}, timer: null, limitMs: 0, t0: performance.now() })
    this.ensure().postMessage({ id, warm: true })
  }

  run(job: Job, limitMs: number): Promise<RunResult> {
    // A worker that has run many programs can trap while a new one starts up, before
    // it prints anything. When that happens, run it once more on a fresh worker: a real
    // crash in the learner's code crashes again the same way.
    const go = async (): Promise<RunResult> => {
      const r = await once()
      if (!r.crashed || r.stdout || r.compileErrors?.length || r.timedOut || r.buildFailed) return r
      this.reset()
      return once()
    }
    const once = () => new Promise<RunResult>((resolve) => {
      const id = ++this.seq
      const t0 = performance.now()
      // A guard for compiling, replaced by the run limit once the program starts.
      const timer = setTimeout(() => {
        this.pending.delete(id)
        this.reset()
        resolve({ runner: 'browser', stdout: '', crashed: 'Compiling took too long. Try again.', ms: performance.now() - t0 })
      }, COMPILE_GUARD_MS)
      this.pending.set(id, { resolve, timer, limitMs, t0 })
      this.ensure().postMessage({ id, source: job.source, fileName: job.fileName, mainClass: job.mainClass })
    })
    const next = this.chain.then(go, go)
    this.chain = next.catch(() => {})
    return next
  }
}

let browser: BrowserRunner | null = null
const runner = () => (browser ??= new BrowserRunner())

export const warmJava = () => {
  if (browserJavaSupported()) runner().warm()
}

export function runInBrowser(job: Job, limitMs = 5000): Promise<RunResult> {
  if (!browserJavaSupported()) {
    return Promise.resolve({ runner: 'browser', stdout: '', crashed: 'This browser can’t run Java yet. Use a current Chrome, Edge or Firefox (Safari 18.2 or later).', ms: 0 })
  }
  return runner().run(job, limitMs)
}

export interface JdkStatus { available: boolean; mode: 'local' | 'sandbox' | 'none'; reason?: string }

export async function jdkStatus(): Promise<JdkStatus> {
  try {
    const r = await fetch('/api/learn/run', { credentials: 'same-origin' })
    return (await r.json()) as JdkStatus
  } catch {
    return { available: false, mode: 'none', reason: 'Couldn’t reach the server.' }
  }
}

export async function runOnJdk(job: Job, limitMs = 5000): Promise<RunResult> {
  const t0 = performance.now()
  try {
    const r = await fetch('/api/learn/run', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...job, timeoutMs: limitMs }),
    })
    const j = (await r.json()) as RunOutput & { detail?: string }
    if (!r.ok) return { runner: 'jdk', stdout: '', crashed: j.detail || 'The Java server couldn’t run this.', ms: performance.now() - t0 }
    return { ...j, runner: 'jdk', ms: performance.now() - t0 }
  } catch {
    return { runner: 'jdk', stdout: '', crashed: 'Couldn’t reach the Java server.', ms: performance.now() - t0 }
  }
}
