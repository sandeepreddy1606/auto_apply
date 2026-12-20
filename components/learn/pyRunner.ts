'use client'

/**
 * Running Python from the course pages: CPython on Pyodide (WebAssembly) in a
 * Web Worker (public/python/python-worker.mjs). Free, and nothing leaves the
 * browser. The first run downloads the interpreter (about 10 MB, cached after).
 *
 * The time limit counts from when the program starts, not while Python loads.
 * A run that goes over is stopped by ending its worker; the next run starts a
 * fresh one.
 */
import { pyRunOutput } from '@/lib/learn/pyharness'

import type { RunResult } from './javaRunner'

const WORKER_URL = '/python/python-worker.mjs'
const LOAD_GUARD_MS = 120_000

type Pending = { resolve: (r: RunResult) => void; timer: ReturnType<typeof setTimeout> | null; limitMs: number; t0: number; filename: string }

class PythonRunner {
  private worker: Worker | null = null
  private seq = 0
  private pending = new Map<number, Pending>()
  private chain: Promise<unknown> = Promise.resolve()

  private ensure(): Worker {
    if (this.worker) return this.worker
    const w = new Worker(WORKER_URL, { type: 'module' })
    w.onmessage = (e: MessageEvent) => this.onMessage(e.data)
    w.onerror = (e) => {
      for (const [id, p] of this.pending) {
        if (p.timer) clearTimeout(p.timer)
        p.resolve({ runner: 'browser', stdout: '', crashed: `Python couldn’t start: ${e.message || 'unknown error'}`, ms: performance.now() - p.t0 })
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

  private onMessage(d: { id: number; phase?: string; done?: boolean; stdout?: string; traceback?: string; fatal?: string }) {
    const p = this.pending.get(d.id)
    if (!p) return
    if (d.phase === 'running') {
      if (p.timer) clearTimeout(p.timer)
      p.timer = setTimeout(() => {
        this.pending.delete(d.id)
        this.reset()
        p.resolve({ runner: 'browser', stdout: '', timedOut: true, ms: performance.now() - p.t0 })
      }, p.limitMs)
      return
    }
    if (!d.done) return
    if (p.timer) clearTimeout(p.timer)
    this.pending.delete(d.id)
    if (d.fatal) {
      // The worker closed itself; start a fresh one next time.
      this.worker = null
      p.resolve({ runner: 'browser', stdout: d.stdout ?? '', crashed: d.fatal, ms: performance.now() - p.t0 })
      return
    }
    p.resolve({ ...pyRunOutput(d.stdout ?? '', d.traceback ?? '', false, p.filename), runner: 'browser', ms: performance.now() - p.t0 })
  }

  warm(): void {
    if (this.worker) return
    const id = ++this.seq
    this.pending.set(id, { resolve: () => {}, timer: null, limitMs: 0, t0: performance.now(), filename: 'main.py' })
    this.ensure().postMessage({ id, warm: true })
  }

  run(source: string, limitMs: number, stdin = '', filename = 'main.py'): Promise<RunResult> {
    const once = () => new Promise<RunResult>((resolve) => {
      const id = ++this.seq
      const t0 = performance.now()
      const timer = setTimeout(() => {
        this.pending.delete(id)
        this.reset()
        resolve({ runner: 'browser', stdout: '', crashed: 'Python took too long to load. Check your connection and try again.', ms: performance.now() - t0 })
      }, LOAD_GUARD_MS)
      this.pending.set(id, { resolve, timer, limitMs, t0, filename })
      this.ensure().postMessage({ id, source, stdin, filename })
    })
    const next = this.chain.then(once, once)
    this.chain = next.catch(() => {})
    return next
  }
}

let runner: PythonRunner | null = null
const get = () => (runner ??= new PythonRunner())

/** Load Python now, so the first Run is quick. */
export const warmPython = () => get().warm()

export function runPythonInBrowser(source: string, limitMs = 5000, stdin = ''): Promise<RunResult> {
  return get().run(source, limitMs, stdin)
}
