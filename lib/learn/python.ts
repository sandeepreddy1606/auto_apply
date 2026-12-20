/**
 * Run a Python program on the Python 3 installed here. Used by the content
 * tests to check every Python example and solution (learners' code runs in
 * their browser, on Pyodide, never here).
 *
 * Runs isolated (-I: no user site, no environment variables, no script folder
 * on the path) in a fresh temporary folder, with a time limit and an output cap.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import type { RunOutput } from './harness'
import { pyRunOutput } from './pyharness'

const MAX_OUT = 200_000

function candidates(): string[] {
  const env = process.env.PYTHON
  // On Windows "python3" is often the Store alias that opens the Store instead of running.
  const defaults = process.platform === 'win32' ? ['python', 'py'] : ['python3', 'python']
  return env ? [env, ...defaults] : defaults
}

function probe(cmd: string): Promise<boolean> {
  return new Promise((resolve) => {
    let out = ''
    const p = spawn(/* turbopackIgnore: true */ cmd, ['--version'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    p.stdout.on('data', (d: Buffer) => (out += d))
    p.stderr.on('data', (d: Buffer) => (out += d))
    p.on('error', () => resolve(false))
    p.on('close', (code) => resolve(code === 0 && /Python 3\.(\d+)/.test(out) && Number(/Python 3\.(\d+)/.exec(out)![1]) >= 10))
  })
}

let found: Promise<string | null> | null = null
/** The Python 3.10+ command to use, or null when there is none. */
export function pythonCommand(): Promise<string | null> {
  found ??= (async () => {
    for (const c of candidates()) if (await probe(c)) return c
    return null
  })()
  return found
}

export const hasPython = async () => (await pythonCommand()) !== null

export interface PyRun extends RunOutput {
  stderr: string
  ms: number
}

/** Runs `source` as main.py. Errors come back as compile errors or a crash line, like the browser runner's. */
export async function runPython(source: string, opts: { timeoutMs?: number; stdin?: string } = {}): Promise<PyRun> {
  const cmd = await pythonCommand()
  if (!cmd) throw new Error('No Python 3.10+ found (set PYTHON to its path)')
  const dir = fs.mkdtempSync(path.join(/* turbopackIgnore: true */ os.tmpdir(), 'aa-py-'))
  try {
    fs.writeFileSync(path.join(/* turbopackIgnore: true */ dir, 'main.py'), source, 'utf8')
    return await new Promise<PyRun>((resolve) => {
      const t0 = Date.now()
      const p = spawn(/* turbopackIgnore: true */ cmd, ['-I', '-X', 'utf8', '-B', 'main.py'], {
        cwd: dir, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true,
        env: { PATH: process.env.PATH ?? '', SystemRoot: process.env.SystemRoot ?? '', TEMP: dir, TMP: dir, PYTHONIOENCODING: 'utf-8' } as unknown as NodeJS.ProcessEnv,
      })
      let out = ''
      let err = ''
      let timedOut = false
      const timer = setTimeout(() => {
        timedOut = true
        p.kill('SIGKILL')
      }, opts.timeoutMs ?? 10_000)
      p.stdout.on('data', (d: Buffer) => {
        if (out.length < MAX_OUT) out += d
        else p.kill('SIGKILL')
      })
      p.stderr.on('data', (d: Buffer) => {
        if (err.length < MAX_OUT) err += d
      })
      p.on('error', (e) => (err += String(e)))
      p.on('close', () => {
        clearTimeout(timer)
        const r = pyRunOutput(out, err, timedOut)
        resolve({ ...r, stderr: err, ms: Date.now() - t0 })
      })
      p.stdin.on('error', () => {})
      p.stdin.end(opts.stdin ?? '')
    })
  } finally {
    try {
      fs.rmSync(/* turbopackIgnore: true */ dir, { recursive: true, force: true })
    } catch {
      /* Windows may hold the folder a moment longer */
    }
  }
}
