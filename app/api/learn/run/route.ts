/**
 * Run Java on a real JDK, for the course (lessons that need full Java: Scanner,
 * exceptions, printf; and "Run on the JDK" anywhere).
 *
 *   GET   { available, mode: 'local' | 'sandbox' | 'none', reason? }
 *   POST  { source, fileName, mainClass, stdin?, timeoutMs? } → { stdout, compileErrors?, crashed?, timedOut? }
 *
 * Where it runs:
 *   sandbox  JAVA_SANDBOX_URL is set: the code goes to the isolated sandbox
 *            server (sandbox/java-runner), never run here.
 *   local    a single-user install (one owner, their own machine): runs on this
 *            computer's JDK with time, memory and output limits, the way an IDE
 *            would run your own code.
 *   none     a hosted, multi-user app without a sandbox: learners' code is never
 *            run on the app server. The browser runner still works.
 */
import { hasJdk, runJdk } from '@/lib/learn/jdk'
import { detail, handler, json, readJson } from '@/lib/server/http'
import { isMultiUser, maybeUserId } from '@/lib/server/tenant'

export const dynamic = 'force-dynamic'

const MAX_SOURCE = 100_000
const MAX_STDIN = 100_000
const MAX_MS = 10_000
const PER_MINUTE = 30

const sandboxUrl = () => process.env.JAVA_SANDBOX_URL?.replace(/\/+$/, '') || ''

async function status() {
  if (sandboxUrl()) return { available: true, mode: 'sandbox' as const }
  if (isMultiUser()) return { available: false, mode: 'none' as const, reason: 'Full Java isn’t set up on this server yet. The in-browser Java still works.' }
  if (await hasJdk()) return { available: true, mode: 'local' as const }
  return { available: false, mode: 'none' as const, reason: 'No JDK is installed on this computer. Install Java 17 or later to use full Java.' }
}

// A small per-user rate limit, and one local run at a time.
const g = globalThis as unknown as { __learnRuns?: Map<string, number[]>; __learnChain?: Promise<unknown> }
const runs: Map<string, number[]> = (g.__learnRuns ??= new Map())
function limited(key: string): boolean {
  const now = Date.now()
  const recent = (runs.get(key) ?? []).filter((t) => now - t < 60_000)
  if (recent.length >= PER_MINUTE) return true
  recent.push(now)
  runs.set(key, recent)
  return false
}

export const GET = handler(async () => json(await status()))

export const POST = handler(async (req: Request) => {
  const b = await readJson<Record<string, unknown>>(req)
  const source = typeof b.source === 'string' ? b.source : ''
  const fileName = typeof b.fileName === 'string' ? b.fileName : 'Main.java'
  const mainClass = typeof b.mainClass === 'string' ? b.mainClass : 'Main'
  const stdin = typeof b.stdin === 'string' ? b.stdin : ''
  const timeoutMs = Math.max(500, Math.min(MAX_MS, Math.round(Number(b.timeoutMs) || 5000)))
  if (!source.trim() || source.length > MAX_SOURCE) return detail('Send Java source up to 100 KB.', 400)
  if (stdin.length > MAX_STDIN) return detail('Input is limited to 100 KB.', 400)
  if (!/^[A-Za-z_][A-Za-z0-9_]{0,60}\.java$/.test(fileName) || !/^[A-Za-z_][A-Za-z0-9_]{0,60}$/.test(mainClass)) return detail('Bad file or class name.', 400)

  const s = await status()
  if (!s.available) return detail(s.reason ?? 'Full Java isn’t available.', 503)
  if (limited(String(maybeUserId() ?? 'local'))) return detail('That’s a lot of runs in a minute. Wait a moment and try again.', 429)

  if (s.mode === 'sandbox') {
    const r = await fetch(`${sandboxUrl()}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.JAVA_SANDBOX_TOKEN ?? ''}` },
      body: JSON.stringify({ source, fileName, mainClass, stdin, timeoutMs }),
      signal: AbortSignal.timeout(60_000),
    }).catch(() => null)
    if (!r || !r.ok) return detail('The Java server didn’t answer. Try again, or use the in-browser Java.', 502)
    return json(await r.json())
  }

  const go = () => runJdk({ source, fileName, mainClass, stdin, timeoutMs })
  const next = (g.__learnChain ?? Promise.resolve()).then(go, go)
  g.__learnChain = next.catch(() => {})
  const r = await next
  return json({ stdout: r.stdout, compileErrors: r.compileErrors, crashed: r.crashed, timedOut: r.timedOut, ms: r.ms })
})
