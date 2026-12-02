/**
 * The live browser: lets you see and use the automation browser from the app,
 * which is how you sign in, solve a CAPTCHA, or click through an odd page when
 * the browser runs on a server (or hidden) and has no window of its own.
 *
 * The browser lives in the worker process, so the worker serves a tiny HTTP
 * endpoint on 127.0.0.1 only, protected by a random token it publishes in the
 * system kv (`worker.remote`). The web server checks that the application
 * belongs to the signed-in user, then forwards:
 *
 *   GET  /screen?sid=N    a JPEG of what the page shows now (+ X-Page-Url, X-Page-Title)
 *   POST /input?sid=N     { type: click | dblclick | scroll | key | type | back | reload, ... }
 *
 * You act; the app never solves anything for you. Coordinates are fractions
 * (0–1) of the picture, so the view can be any size.
 */
import crypto from 'node:crypto'
import http from 'node:http'

import type { Page } from 'playwright'

import { activePage } from './browser'
import { parseInput } from './remote-input'
import type { RemoteInput } from './remote-input'

async function viewport(page: Page): Promise<{ w: number; h: number }> {
  const v = page.viewportSize()
  if (v) return { w: v.width, h: v.height }
  // A visible window has no fixed viewport: ask the page.
  return page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }))
}

export async function perform(page: Page, i: RemoteInput): Promise<void> {
  if (i.type === 'click' || i.type === 'dblclick' || i.type === 'scroll') {
    const { w, h } = await viewport(page)
    const x = Math.round(i.x * w)
    const y = Math.round(i.y * h)
    if (i.type === 'scroll') {
      await page.mouse.move(x, y)
      await page.mouse.wheel(0, i.dy)
    } else await page.mouse.click(x, y, { clickCount: i.type === 'dblclick' ? 2 : 1 })
    return
  }
  if (i.type === 'key') {
    await page.keyboard.press(i.key === 'Space' ? ' ' : i.key)
    return
  }
  if (i.type === 'type') {
    await page.keyboard.type(i.text, { delay: 15 })
    return
  }
  if (i.type === 'back') await page.goBack({ timeout: 15_000 }).catch(() => null)
  else await page.reload({ timeout: 20_000 }).catch(() => null)
}

/**
 * Start the endpoint (worker only). Calls `publish` with where to reach it;
 * the caller stores that in the system kv.
 */
export function startRemote(publish: (where: { port: number; token: string; pid: number }) => Promise<void>): http.Server {
  const token = crypto.randomBytes(24).toString('hex')
  const server = http.createServer((req, res) => {
    void handle(req, res, token).catch((e) => {
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' })
      res.end((e as Error).message.split('\n')[0].slice(0, 200))
    })
  })
  server.listen(0, '127.0.0.1', () => {
    const addr = server.address()
    if (addr && typeof addr === 'object') void publish({ port: addr.port, token, pid: process.pid })
  })
  return server
}

async function handle(req: http.IncomingMessage, res: http.ServerResponse, token: string): Promise<void> {
  const given = String(req.headers['x-remote-token'] ?? '')
  if (given.length !== token.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(token))) {
    res.writeHead(403).end()
    return
  }
  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  const sid = Number(url.searchParams.get('sid'))
  const page = Number.isInteger(sid) && sid > 0 ? activePage(sid) : null
  if (!page) {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('closed')
    return
  }
  if (req.method === 'GET' && url.pathname === '/screen') {
    const jpg = await page.screenshot({ type: 'jpeg', quality: 62, timeout: 8_000, caret: 'initial' })
    const title = (await page.title().catch(() => '')).slice(0, 200)
    res.writeHead(200, {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'no-store',
      // Header values must be plain ASCII.
      'X-Page-Url': encodeURIComponent(page.url().slice(0, 500)),
      'X-Page-Title': encodeURIComponent(title),
    })
    res.end(jpg)
    return
  }
  if (req.method === 'POST' && url.pathname === '/input') {
    const chunks: Buffer[] = []
    let size = 0
    for await (const c of req) {
      size += (c as Buffer).length
      if (size > 16_384) {
        res.writeHead(413).end()
        return
      }
      chunks.push(c as Buffer)
    }
    let body: Record<string, unknown>
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
    } catch {
      res.writeHead(400).end('bad json')
      return
    }
    const input = parseInput(body)
    if (typeof input === 'string') {
      res.writeHead(400, { 'Content-Type': 'text/plain' }).end(input)
      return
    }
    await perform(page, input)
    res.writeHead(204).end()
    return
  }
  res.writeHead(404).end()
}
