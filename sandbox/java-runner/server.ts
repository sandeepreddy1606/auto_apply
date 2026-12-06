/**
 * The Java sandbox: runs learners' code for the hosted app, on its own
 * machine, inside a locked-down container (see README.md). It does one thing:
 *
 *   POST /run   Authorization: Bearer <JAVA_SANDBOX_TOKEN>
 *               { source, fileName, mainClass, stdin?, timeoutMs? }
 *            →  { stdout, compileErrors?, crashed?, timedOut?, ms }
 *   GET  /health
 *
 * Limits here are the inner layer (time, JVM memory and stack, output size,
 * two runs at a time); the container and the machine's firewall are the outer
 * ones (no network out, capped memory and processes, read-only filesystem).
 *
 *   node --experimental-strip-types sandbox/java-runner/server.ts
 */
import http from 'node:http'

import { runJdk } from '../../lib/learn/jdk.ts'

const PORT = Number(process.env.PORT || 8790)
const TOKEN = process.env.JAVA_SANDBOX_TOKEN || ''
const MAX_BODY = 300_000
const PARALLEL = Math.max(1, Number(process.env.SANDBOX_PARALLEL || 2))

if (TOKEN.length < 24) {
  console.error('Set JAVA_SANDBOX_TOKEN to a long random secret (24+ characters).')
  process.exit(1)
}

let active = 0
const queue: (() => void)[] = []
const slot = () => new Promise<void>((resolve) => {
  if (active < PARALLEL) {
    active++
    resolve()
  } else queue.push(() => {
    active++
    resolve()
  })
})
const release = () => {
  active--
  queue.shift()?.()
}

const send = (res: http.ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, active, queued: queue.length })
  if (req.method !== 'POST' || req.url !== '/run') return send(res, 404, { detail: 'Not found' })
  if (req.headers.authorization !== `Bearer ${TOKEN}`) return send(res, 401, { detail: 'Unauthorized' })
  let size = 0
  const chunks: Buffer[] = []
  req.on('data', (c: Buffer) => {
    size += c.length
    if (size > MAX_BODY) req.destroy()
    else chunks.push(c)
  })
  req.on('end', async () => {
    let b: Record<string, unknown>
    try {
      b = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      return send(res, 400, { detail: 'Bad JSON' })
    }
    const fileName = String(b.fileName ?? 'Main.java')
    const mainClass = String(b.mainClass ?? 'Main')
    if (typeof b.source !== 'string' || !/^[A-Za-z_]\w{0,60}\.java$/.test(fileName) || !/^[A-Za-z_]\w{0,60}$/.test(mainClass)) return send(res, 400, { detail: 'Bad request' })
    if (queue.length > 20) return send(res, 503, { detail: 'Busy' })
    await slot()
    try {
      const r = await runJdk({
        source: b.source, fileName, mainClass,
        stdin: typeof b.stdin === 'string' ? b.stdin.slice(0, 100_000) : '',
        timeoutMs: Math.max(500, Math.min(10_000, Number(b.timeoutMs) || 5000)),
      })
      send(res, 200, { stdout: r.stdout, compileErrors: r.compileErrors, crashed: r.crashed, timedOut: r.timedOut, ms: r.ms })
    } catch (e) {
      send(res, 500, { detail: String((e as Error).message) })
    } finally {
      release()
    }
  })
}).listen(PORT, () => console.log(`java sandbox listening on :${PORT} (${PARALLEL} at a time)`))
