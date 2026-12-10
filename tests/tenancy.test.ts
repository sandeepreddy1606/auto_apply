/**
 * Multi-user isolation (the hosted app): two accounts on one database must
 * never see or change each other's data, and code that forgets to say who
 * it's acting for must fail instead of guessing.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'autoapply-tenancy-'))
process.env.AUTO_APPLY_DATA_DIR = tmpDir
process.env.AUTO_APPLY_MULTI_USER = '1'
delete process.env.DATABASE_URL

const { runAs, runAsSystem, currentUserId } = await import('../lib/server/tenant.ts')
const auth = await import('../lib/server/auth.ts')
const db = await import('../lib/server/db.ts')
const queue = await import('../lib/tasks/queue.ts')
const settings = await import('../lib/server/settings.ts')
const resumes = await import('../lib/resume/store.ts')
const learn = await import('../lib/apply/learn.ts')
const jobs = await import('../lib/jobs/store.ts')
const sessions = await import('../lib/apply/sessions.ts')

after(() => {
  delete process.env.AUTO_APPLY_MULTI_USER
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  } catch {
    /* EBUSY on Windows */
  }
})

let A = 0
let B = 0
const asA = <T>(fn: () => T) => runAs(A, fn)
const asB = <T>(fn: () => T) => runAs(B, fn)

before(async () => {
  A = (await auth.signUp({ name: 'Asha', email: 'asha@example.com', password: 'correct horse battery 1' })).user.id
  B = (await auth.signUp({ name: 'Bilal', email: 'bilal@example.com', password: 'correct horse battery 2' })).user.id
})

describe('accounts', () => {
  test('the first sign-up is the owner, later ones are members, sign-up stays open', async () => {
    assert.equal((await auth.getUser(A))?.role, 'owner')
    assert.equal((await auth.getUser(B))?.role, 'member')
    assert.equal(await auth.signupOpen(), true)
    await assert.rejects(auth.signUp({ name: 'Again', email: 'asha@example.com', password: 'another long pass 9' }), /already exists/)
    await assert.rejects(auth.signUp({ name: 'Again', email: ' ASHA@Example.com ', password: 'another long pass 9' }), /already exists/)
    // Two sign-ups with one email at the same moment: one account, and a clear message for the other.
    const both = await Promise.allSettled([1, 2].map((i) => auth.signUp({ name: `Twin ${i}`, email: 'twin@example.com', password: `twin long pass ${i}` })))
    assert.equal(both.filter((r) => r.status === 'fulfilled').length, 1)
    const lost = both.find((r) => r.status === 'rejected') as PromiseRejectedResult
    assert.match(lost.reason.message, /already exists/)
    assert.equal(lost.reason.status, 409)
  })

  test('no user, no data: forgetting the context throws instead of guessing', async () => {
    assert.throws(() => currentUserId(), /signed-in user/)
    await assert.rejects(db.listCompanies(), /signed-in user/)
    await assert.rejects(runAsSystem(() => db.listCompanies()), /runAs/)
  })
})

describe('isolation', () => {
  test('companies and jobs', async () => {
    const ca = (await asA(() => db.addCompany('Stripe', 'https://boards.greenhouse.io/stripe')))!
    // Both can watch the same careers page.
    const cb = (await asB(() => db.addCompany('Stripe', 'https://boards.greenhouse.io/stripe')))!
    assert.notEqual(ca.id, cb.id)
    await asA(() => db.insertCompanyJob({ companyId: ca.id, url: 'https://x/1', title: 'Backend Engineer', location: 'Remote' }))
    assert.equal((await asA(() => db.listCompanies())).length, 1)
    assert.equal((await asB(() => db.listCompanyJobs({ view: 'everything' }))).length, 0)
    assert.equal((await asA(() => db.listCompanyJobs({ view: 'everything' }))).length, 1)
    // B can't read, change or delete A's company by id.
    assert.equal(await asB(() => db.getCompany(ca.id)), null)
    await asB(() => db.updateCompany(ca.id, { name: 'Hacked' }))
    await asB(() => db.deleteCompany(ca.id))
    assert.equal((await asA(() => db.getCompany(ca.id)))?.name, 'Stripe')
    // ...nor add jobs to it, nor sync it.
    await assert.rejects(asB(() => db.insertCompanyJob({ companyId: ca.id, url: 'https://x/2', title: 'Spy', location: null })))
    const sync = await asB(() => db.syncCompanyJobs(ca.id, [{ title: 'Spy', url: 'https://x/3', location: null, matched: true, match_reason: null }]))
    assert.equal(sync.found, 0)
    const listA = await asA(() => jobs.listJobs({ view: 'all' }))
    assert.equal(listA.total, 1)
    assert.equal((await asB(() => jobs.listJobs({ view: 'all' }))).total, 0)
    assert.equal(await asB(() => jobs.getJob(listA.items[0].id)), null)
  })

  test('resumes', async () => {
    const base = await asA(() => resumes.createBase('Asha CV', '\\documentclass{article}\\begin{document}A\\end{document}'))
    assert.equal((await asA(() => resumes.listBases())).length, 1)
    assert.equal((await asB(() => resumes.listBases())).length, 0, 'no seed resume for a new customer either')
    assert.equal(await asB(() => resumes.getBase(base.id)), null)
    await asB(() => resumes.deleteBase(base.id))
    assert.ok(await asA(() => resumes.getBase(base.id)))
  })

  test('learned answers are private; form-field mappings are shared', async () => {
    await asA(() => learn.addBankEntry('Notice period?', '30 days'))
    assert.equal((await asA(() => learn.listBank())).length, 1)
    assert.equal((await asB(() => learn.listBank())).length, 0)
    const field = { id: 'f1', label: 'Email address', kind: 'text', required: true, options: [] } as never
    await asA(() => learn.rememberMapping(field, 'asha@example.com', 'greenhouse', { email: 'asha@example.com' }))
    const forB = await asB(() => learn.loadMappings('greenhouse'))
    assert.equal(forB.length, 1, 'B benefits from what A taught')
    assert.equal(forB[0].profile_key, 'email')
  })

  test('key-value data, settings and tasks', async () => {
    await asA(() => queue.kvSet('courses.progress', { done: 3 }))
    assert.deepEqual((await asA(() => queue.kvGet('courses.progress')))?.value, { done: 3 })
    assert.equal(await asB(() => queue.kvGet('courses.progress')), null)

    asA(() => settings.save({ profile: { ...settings.DEFAULTS.profile, full_name: 'Asha Rao' } }))
    assert.equal(asA(() => settings.load()).profile.full_name, 'Asha Rao')
    assert.equal(asB(() => settings.load()).profile.full_name, '')

    const t = await asA(() => queue.enqueue('jobs.rescore', {}))
    assert.equal((await asA(() => queue.getTask(t)))?.user_id, A)
    assert.equal(await asB(() => queue.getTask(t)), null)
  })

  test('applications', async () => {
    const job = (await asA(() => jobs.listJobs({ view: 'all' }))).items[0]
    const sid = await asA(() => sessions.createSession({ job_id: job.id, ats_type: null, apply_url: 'https://x/1', jd_snapshot: null }))
    assert.ok(await asA(() => sessions.getSession(sid)))
    assert.equal(await asB(() => sessions.getSession(sid)), null)
    assert.equal((await asB(() => sessions.eventsSince(sid))).length, 0)
    assert.ok((await asA(() => sessions.eventsSince(sid))).length > 0)
    assert.equal((await asB(() => sessions.listSessions())).length, 0)
  })
})
