/**
 * The courses live in the database (lib/learn/catalog.ts) and the browser only
 * gets what lib/learn/public.ts lets through:
 *
 *   - seeding stores every course exactly, and re-seeding only touches what changed
 *   - nothing sent to a browser carries a quiz answer, an explanation, a hidden
 *     test, a solution or a design checklist
 *   - no page or component imports the authored courses or the database copy
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, test } from 'node:test'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'autoapply-catalog-'))
process.env.AUTO_APPLY_DATA_DIR = tmpDir
delete process.env.DATABASE_URL
delete process.env.AUTO_APPLY_MULTI_USER

const catalog = await import('../lib/learn/catalog.ts')
const pub = await import('../lib/learn/public.ts')
const learn = await import('../lib/learn/index.ts')
const stages = await import('../lib/learn/stages.ts')
const { SOURCE_COURSES } = await import('../lib/learn/source.ts')

type Course = import('../lib/learn/types.ts').LearnCourse

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T

before(async () => {
  await catalog.seedCourses(SOURCE_COURSES)
})
after(() => {
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  } catch {
    /* EBUSY on Windows */
  }
})

describe('the courses in the database', () => {
  test('every course reads back exactly as written', async () => {
    const listed = await catalog.listCourses()
    assert.deepEqual(listed.map((c) => c.slug), SOURCE_COURSES.map((c) => c.slug), 'in the same order')
    for (const c of SOURCE_COURSES) {
      catalog.clearCourseCache()
      const back = await catalog.loadCourse(c.slug)
      assert.deepEqual(back, clone({ ...c, lang: c.lang ?? 'java' }), c.slug)
    }
    assert.equal(await catalog.loadCourse('no-such-course'), null)
  })

  test('seeding again changes nothing; an edit, a new problem and a removal are applied', async () => {
    const again = await catalog.seedCourses(SOURCE_COURSES)
    assert.deepEqual(again.topics, { added: 0, changed: 0, removed: 0, total: again.topics.total })
    assert.deepEqual(again.problems, { added: 0, changed: 0, removed: 0, total: again.problems.total })

    const edited = clone(SOURCE_COURSES) as Course[]
    const java = edited.find((c) => c.slug === 'dsa-java')!
    const withProblems = learn.topicsOf(java).filter((r) => r.topic.problems.length > 1)
    const first = withProblems[0].topic
    first.summary = 'Edited summary.'
    const moved = first.problems.pop()!
    const second = withProblems[1].topic
    second.problems.push({ ...moved, id: `${moved.id}-copy`, title: `${moved.title} (copy)` })
    const before = await catalog.loadCourse('dsa-java')
    const r = await catalog.seedCourses(edited)
    assert.equal(r.topics.changed, 1)
    assert.deepEqual([r.problems.added, r.problems.removed], [1, 1])
    const now = await catalog.loadCourse('dsa-java')
    assert.notEqual(now, before, 'a changed course is read again, not served from the cache')
    assert.equal(learn.findTopic(now!, first.id)!.topic.summary, 'Edited summary.')
    assert.ok(learn.findTopic(now!, second.id)!.topic.problems.some((p) => p.id === `${moved.id}-copy`))
    assert.ok(!learn.findTopic(now!, first.id)!.topic.problems.some((p) => p.id === moved.id))

    // A production build's export (scripts/learn-export.ts) seeds the same way.
    const file = path.join(tmpDir, 'learn-courses.json')
    fs.writeFileSync(file, JSON.stringify({ courses: SOURCE_COURSES }))
    const fromExport = await catalog.seedFromExport(file)
    assert.equal(fromExport?.topics.changed, 1, 'the edited topic goes back')
    assert.equal(await catalog.seedFromExport(path.join(tmpDir, 'missing.json')), null)

    // Back to the real courses for the other tests.
    await catalog.seedCourses(SOURCE_COURSES)
    assert.deepEqual(await catalog.loadCourse('dsa-java'), clone({ ...SOURCE_COURSES.find((c) => c.slug === 'dsa-java')!, lang: 'java' }))
  })
})

describe('what the browser is sent', () => {
  /** Every key anywhere in a value. */
  const keys = (v: unknown, out = new Set<string>()): Set<string> => {
    if (Array.isArray(v)) for (const x of v) keys(x, out)
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.add(k); keys(x, out) }
    return out
  }

  for (const c of SOURCE_COURSES) {
    test(`${c.slug}: no answers, explanations, hidden tests, solutions or checklists`, () => {
      const outline = pub.outlineOf(c)
      const outlineKeys = keys(outline)
      for (const k of ['steps', 'tests', 'approaches', 'assessment', 'checklist', 'starter', 'hints', 'why', 'answer', 'answers']) assert.ok(!outlineKeys.has(k), `the outline has no "${k}"`)

      for (const { topic } of learn.topicsOf(c)) {
        const sent = pub.publicTopic(topic)
        const quiz = [...sent.assessment.quiz, ...Object.values(sent.steps).flat().filter((b) => b.t === 'quiz').map((b) => (b as { item: object }).item)]
        for (const q of quiz) for (const k of ['answer', 'answers', 'why']) assert.ok(!(k in q), `${topic.id}: quiz ${(q as { id: string }).id} has no "${k}"`)
        for (const q of topic.assessment.quiz.filter((x) => x.kind === 'order')) {
          const shown = sent.assessment.quiz.find((x) => x.id === q.id) as { items: string[] }
          assert.notDeepEqual(shown.items, (q as { items: string[] }).items, `${q.id}: never in the right order`)
          assert.deepEqual([...shown.items].sort(), [...(q as { items: string[] }).items].sort())
        }
        for (const p of sent.problems) {
          const full = topic.problems.find((x) => x.id === p.id)!
          assert.equal(typeof p.approaches, 'number', `${p.id}: only how many solutions there are`)
          assert.ok(p.tests.every((x) => x.sample), `${p.id}: only sample tests`)
          assert.equal(p.tests.length + p.hidden, full.tests.length)
        }
        if (topic.design) {
          assert.ok(!('checklist' in sent.design!), `${topic.id}: no checklist`)
          assert.equal(sent.design!.checklistSize, topic.design.checklist.length)
        }
        // Nothing hidden turns up anywhere in what's sent, under any key.
        const text = JSON.stringify(sent)
        for (const p of topic.problems) {
          for (const a of p.approaches) assert.ok(!text.includes(JSON.stringify(a.code)), `${p.id}: solution code is not sent`)
        }
        // (An explanation that repeats a sentence of the lesson itself is in the lesson anyway.)
        const lesson = JSON.stringify({ ...topic, assessment: null, problems: null, steps: Object.values(topic.steps).flat().filter((b) => b.t !== 'quiz') })
        for (const q of [...topic.assessment.quiz]) {
          if (!lesson.includes(JSON.stringify(q.why))) assert.ok(!text.includes(JSON.stringify(q.why)), `${q.id}: explanation is not sent`)
        }
      }
    })
  }

  test('a topic sent to the browser still has every stage the full topic has', () => {
    for (const c of SOURCE_COURSES) {
      for (const { topic } of learn.topicsOf(c)) {
        const sent = pub.publicTopic(topic)
        assert.deepEqual(stages.stagesOf(sent, c.lang).map((s) => s.id), stages.stagesOf(topic, c.lang).map((s) => s.id), topic.id)
        assert.deepEqual(sent.shape, pub.topicHead(topic).shape)
      }
    }
  })
})

describe('nothing in the browser bundle holds course content', () => {
  const ROOT = path.resolve(import.meta.dirname, '..')
  const files = (dir: string): string[] =>
    fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
      const rel = path.join(dir, e.name)
      return e.isDirectory() ? files(rel) : /\.(ts|tsx)$/.test(e.name) ? [rel] : []
    })
  /** Modules only the server may load: the authored courses and the database copy. */
  const SERVER_ONLY = /from ['"](@\/content\/|@\/lib\/learn\/(source|catalog|store)['"]|\.\.?\/(source|catalog)['"])/

  test('pages and components import no course content (types are fine)', () => {
    const offenders = [...files('components'), ...files('app').filter((f) => !f.split(path.sep).includes('api'))].filter((f) =>
      fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').some((line) => /^\s*import\s/.test(line) && !/^\s*import\s+type\s/.test(line) && SERVER_ONLY.test(line)),
    )
    assert.deepEqual(offenders, [])
  })

  test('the shared learn modules import no course content', () => {
    for (const f of ['lib/learn/index.ts', 'lib/learn/public.ts', 'lib/learn/types.ts', 'lib/learn/stages.ts', 'lib/learn/mastery.ts', 'lib/learn/harness.ts', 'lib/learn/pyharness.ts']) {
      const text = fs.readFileSync(path.join(ROOT, f), 'utf8')
      assert.ok(!/@\/content\/|from ['"]\.\/(source|catalog)['"]/.test(text), f)
    }
  })
})
