/**
 * Server-side applying: the live browser's input checks, the input actually
 * landing in a real (headless) page, the worker endpoint's token check, and
 * starting several applications at once.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, describe, test } from 'node:test'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'autoapply-live-'))
process.env.AUTO_APPLY_DATA_DIR = tmpDir
delete process.env.DATABASE_URL

const { parseInput, KEYS } = await import('../lib/apply/remote-input.ts')
const { perform, startRemote } = await import('../lib/apply/remote.ts')
const { parseBatch, MAX_BATCH } = await import('../lib/apply/batch.ts')
const { canMove } = await import('../lib/apply/sessions.ts')
const { canControl, canWatch } = await import('../lib/apply/remote-client.ts')

after(() => {
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  } catch {
    /* EBUSY on Windows */
  }
})

describe('live browser input', () => {
  test('clicks need coordinates inside the picture', () => {
    assert.deepEqual(parseInput({ type: 'click', x: 0.5, y: '0.25' }), { type: 'click', x: 0.5, y: 0.25 })
    assert.equal(typeof parseInput({ type: 'click', x: 1.2, y: 0.5 }), 'string')
    assert.equal(typeof parseInput({ type: 'click', x: 'left', y: 0.5 }), 'string')
    assert.equal(typeof parseInput({ type: 'dblclick', x: -0.1, y: 0 }), 'string')
  })

  test('only plain navigation keys; text is capped; scroll is bounded', () => {
    assert.deepEqual(parseInput({ type: 'key', key: 'Enter' }), { type: 'key', key: 'Enter' })
    for (const bad of ['Control+a', 'F12', 'Meta+r', '']) assert.equal(typeof parseInput({ type: 'key', key: bad }), 'string', bad)
    assert.ok(!KEYS.has('Control+v'))
    const t = parseInput({ type: 'type', text: 'x'.repeat(5000) }) as { text: string }
    assert.equal(t.text.length, 2000)
    assert.equal(typeof parseInput({ type: 'type', text: '' }), 'string')
    assert.deepEqual(parseInput({ type: 'scroll', dy: 99999 }), { type: 'scroll', x: 0.5, y: 0.5, dy: 3000 })
    assert.equal(typeof parseInput({ type: 'scroll', dy: 0 }), 'string')
    assert.equal(typeof parseInput({ type: 'navigate', url: 'https://evil.example' }), 'string')
    assert.deepEqual(parseInput({ type: 'back' }), { type: 'back' })
  })

  test('you can watch until it is finished, and act only when the automation has stopped', () => {
    const s = (status: string) => ({ status }) as Parameters<typeof canControl>[0]
    assert.equal(canControl(s('blocked')), null)
    assert.equal(canControl(s('reviewing')), null)
    assert.match(canControl(s('filling'))!, /being worked on/)
    assert.match(canControl(s('submitted'))!, /submitted/)
    assert.equal(canWatch(s('filling')), true)
    assert.equal(canWatch(s('cancelled')), false)
  })
})

describe('live browser in a real page', async () => {
  let chromium: typeof import('playwright').chromium | null = null
  try {
    ;({ chromium } = await import('playwright'))
  } catch {
    chromium = null
  }

  test('clicks land where you clicked, and typing and keys reach the page', { skip: !chromium && 'playwright not installed' }, async () => {
    const browser = await chromium!.launch({ headless: true }).catch(() => null)
    if (!browser) return // no Chromium on this machine
    try {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
      await page.setContent(`
        <style>body{margin:0} input{position:absolute;left:100px;top:100px;width:200px;height:30px}
        button{position:absolute;left:500px;top:400px;width:120px;height:40px} .tall{height:3000px}</style>
        <form onsubmit="event.preventDefault(); document.title='sent:' + this.q.value">
          <input name="q"><button type="button" onclick="document.body.dataset.clicked='yes'">Go</button>
        </form><div class="tall"></div>`)
      // The input's centre is at (200, 115) of 800 × 600.
      await perform(page, { type: 'click', x: 200 / 800, y: 115 / 600 })
      await perform(page, { type: 'type', text: 'Priya' })
      assert.equal(await page.inputValue('input'), 'Priya')
      await perform(page, { type: 'key', key: 'Backspace' })
      assert.equal(await page.inputValue('input'), 'Priy')
      await perform(page, { type: 'key', key: 'Enter' })
      assert.equal(await page.title(), 'sent:Priy')
      await perform(page, { type: 'click', x: 560 / 800, y: 420 / 600 })
      assert.equal(await page.evaluate(() => document.body.dataset.clicked), 'yes')
      await perform(page, { type: 'scroll', x: 0.5, y: 0.5, dy: 700 })
      await page.waitForFunction(() => window.scrollY > 0, null, { timeout: 3000 })
    } finally {
      await browser.close()
    }
  })
})

describe('the worker endpoint', () => {
  test('refuses requests without the token, and unknown applications', async () => {
    let where: { port: number; token: string } | null = null
    const server = startRemote(async (w) => {
      where = w
    })
    try {
      for (let i = 0; i < 50 && !where; i++) await new Promise((r) => setTimeout(r, 20))
      assert.ok(where, 'published where to reach it')
      const { port, token } = where as { port: number; token: string }
      assert.equal((await fetch(`http://127.0.0.1:${port}/screen?sid=1`)).status, 403)
      assert.equal((await fetch(`http://127.0.0.1:${port}/screen?sid=1`, { headers: { 'x-remote-token': 'x'.repeat(token.length) } })).status, 403)
      assert.equal((await fetch(`http://127.0.0.1:${port}/screen?sid=987654`, { headers: { 'x-remote-token': token } })).status, 404)
      // Only on the loopback interface.
      assert.equal((server.address() as { address: string }).address, '127.0.0.1')
    } finally {
      server.close()
    }
  })
})

describe('applying to several jobs', () => {
  test('job ids are cleaned, de-duplicated and capped', () => {
    assert.deepEqual(parseBatch({ job_ids: [3, '3', 5, -1, 'x', 2.5], tailor: true }), { jobIds: [3, 5], tailor: true })
    assert.equal(typeof parseBatch({ job_ids: [] }), 'string')
    assert.equal(typeof parseBatch({}), 'string')
    assert.equal(typeof parseBatch({ job_ids: Array.from({ length: MAX_BATCH + 1 }, (_, i) => i + 1) }), 'string')
    assert.equal((parseBatch({ job_ids: [1] }) as { tailor: boolean }).tailor, false)
  })

  test('a batch application that cannot prepare a resume can stop with a reason', () => {
    assert.ok(canMove('created', 'failed'))
    assert.ok(canMove('resume_ready', 'failed'))
    assert.ok(!canMove('created', 'submitted'))
  })
})
