/**
 * Compile and run one Java program on a real JDK, with limits: a time limit
 * for compiling and for running, a memory and stack size for the JVM, capped
 * output, and its own temporary folder (deleted afterwards).
 *
 * Who may use it (see app/api/learn/run): the content tests, a single-user
 * install running its owner's own code (like an IDE would), and the sandbox
 * service (sandbox/java-runner), which runs it inside an isolated container on
 * its own machine. A hosted, multi-user app never runs learners' code itself.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export interface JdkRequest {
  source: string
  fileName?: string
  mainClass?: string
  stdin?: string
  /** Running time limit (compiling has its own). */
  timeoutMs?: number
}

export interface JdkResult {
  stdout: string
  stderr: string
  compileErrors?: { line: number; message: string }[]
  timedOut?: boolean
  /** An error the program didn't catch (its stack trace's first line). */
  crashed?: string
  exitCode: number | null
  ms: { compile: number; run: number }
}

const MAX_OUT = 200_000
const COMPILE_MS = 30_000

/** The JDK tools to use: JAVA_HOME's, or whatever is on the PATH. */
export function jdkTools(): { javac: string; java: string } {
  const home = process.env.JAVA_HOME
  const ext = process.platform === 'win32' ? '.exe' : ''
  // turbopackIgnore: these are paths on the machine at run time, not files of this project to bundle.
  if (home && fs.existsSync(path.join(/* turbopackIgnore: true */ home, 'bin', `javac${ext}`))) {
    return { javac: path.join(/* turbopackIgnore: true */ home, 'bin', `javac${ext}`), java: path.join(/* turbopackIgnore: true */ home, 'bin', `java${ext}`) }
  }
  return { javac: 'javac', java: 'java' }
}

let available: Promise<boolean> | null = null
/** Is a JDK (javac) installed here? */
export function hasJdk(): Promise<boolean> {
  available ??= new Promise((resolve) => {
    const p = spawn(/* turbopackIgnore: true */ jdkTools().javac, ['-version'], { stdio: 'ignore' })
    p.on('error', () => resolve(false))
    p.on('close', (code) => resolve(code === 0))
  })
  return available
}

function run(cmd: string, args: string[], opts: { cwd: string; stdin?: string; timeoutMs: number }): Promise<{ out: string; err: string; code: number | null; timedOut: boolean; ms: number }> {
  return new Promise((resolve) => {
    const t0 = Date.now()
    const p = spawn(/* turbopackIgnore: true */ cmd, args, { cwd: opts.cwd, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env: { PATH: process.env.PATH ?? '', JAVA_HOME: process.env.JAVA_HOME ?? '', SystemRoot: process.env.SystemRoot ?? '', TEMP: opts.cwd, TMP: opts.cwd } as unknown as NodeJS.ProcessEnv })
    let out = ''
    let err = ''
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      p.kill('SIGKILL')
    }, opts.timeoutMs)
    p.stdout.on('data', (d: Buffer) => {
      if (out.length < MAX_OUT) out += d
      else p.kill('SIGKILL')
    })
    p.stderr.on('data', (d: Buffer) => {
      if (err.length < MAX_OUT) err += d
    })
    p.on('error', (e) => {
      err += String(e)
    })
    p.on('close', (code) => {
      clearTimeout(timer)
      resolve({ out: out.slice(0, MAX_OUT), err: err.slice(0, MAX_OUT), code, timedOut, ms: Date.now() - t0 })
    })
    p.stdin.on('error', () => {})
    p.stdin.end(opts.stdin ?? '')
  })
}

/** javac's "File.java:12: error: message" lines, as line and message. */
export function parseJavacErrors(text: string, fileName: string): { line: number; message: string }[] {
  const out: { line: number; message: string }[] = []
  const lines = text.split(/\r?\n/)
  const head = new RegExp(`^${fileName.replace('.', '\\.')}:(\\d+): error: (.*)$`)
  for (let i = 0; i < lines.length; i++) {
    const m = head.exec(lines[i])
    if (m) out.push({ line: Number(m[1]), message: m[2] })
  }
  return out
}

export async function runJdk(req: JdkRequest): Promise<JdkResult> {
  const fileName = req.fileName ?? 'Main.java'
  const mainClass = req.mainClass ?? 'Main'
  const dir = fs.mkdtempSync(path.join(/* turbopackIgnore: true */ os.tmpdir(), 'aa-java-'))
  const { javac, java } = jdkTools()
  try {
    fs.writeFileSync(path.join(/* turbopackIgnore: true */ dir, fileName), req.source, 'utf8')
    const c = await run(javac, ['-J-Xmx384m', '-encoding', 'UTF-8', '-nowarn', '-d', dir, fileName], { cwd: dir, timeoutMs: COMPILE_MS })
    if (c.timedOut || c.code !== 0) {
      const errors = parseJavacErrors(c.err, fileName)
      return {
        stdout: '', stderr: c.err, exitCode: c.code, ms: { compile: c.ms, run: 0 },
        compileErrors: errors.length ? errors : [{ line: 0, message: c.timedOut ? 'Compiling took too long.' : c.err.trim().split('\n')[0] || 'Compilation failed.' }],
      }
    }
    const r = await run(java, ['-Xmx256m', '-Xss8m', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', '-Dfile.encoding=UTF-8', '-cp', dir, mainClass], { cwd: dir, stdin: req.stdin, timeoutMs: req.timeoutMs ?? 10_000 })
    const crashLine = r.code !== 0 && !r.timedOut ? (/^Exception in thread "main" (.*)$/m.exec(r.err)?.[1] ?? r.err.trim().split('\n')[0]) : undefined
    return { stdout: r.out, stderr: r.err, exitCode: r.code, timedOut: r.timedOut || undefined, crashed: crashLine || undefined, ms: { compile: c.ms, run: r.ms } }
  } finally {
    try {
      fs.rmSync(/* turbopackIgnore: true */ dir, { recursive: true, force: true })
    } catch {
      /* Windows may hold the folder a moment longer */
    }
  }
}
