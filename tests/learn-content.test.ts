/**
 * Every lesson is checked, not trusted:
 *   - the content's structure (ids, prerequisites, answers, hints, tests)
 *   - every runnable example (Java or Python) runs and prints what the lesson says
 *   - every approach to every problem passes all its tests
 *   - every starter compiles
 *   - every "predict the output" question has the right answer
 *   - design courses: every topic has an exercise with a real checklist
 * Java checks run on the JDK installed here (javac 17+), Python checks on the
 * Python 3.10+ installed here; they're skipped, with a note, where there's none.
 */
import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'

const learn = await import('../lib/learn/index.ts')
const { SOURCE_COURSES } = await import('../lib/learn/source.ts')
const { buildProgram, judge, newMarker } = await import('../lib/learn/harness.ts')
const { hasJdk, runJdk } = await import('../lib/learn/jdk.ts')
const { buildPyProgram } = await import('../lib/learn/pyharness.ts')
const { hasPython, runPython } = await import('../lib/learn/python.ts')

let jdk = false
let python = false
before(async () => {
  jdk = await hasJdk()
  python = await hasPython()
  if (!jdk) console.warn('[learn-content] no JDK found: Java checks are skipped')
  if (!python) console.warn('[learn-content] no Python 3.10+ found: Python checks are skipped')
})

const wrapMain = (code: string) => (/\bclass\s+\w+/.test(code) ? code : `public class Main {\n    public static void main(String[] args) {\n${code.split('\n').map((l) => `        ${l}`).join('\n')}\n    }\n}\n`)
const mainName = (code: string) => /public\s+class\s+(\w+)/.exec(code)?.[1] ?? /class\s+(\w+)\s*\{[\s\S]*public\s+static\s+void\s+main/.exec(code)?.[1] ?? 'Main'

for (const course of SOURCE_COURSES) {
  const ids = learn.curriculumIds(course)
  const topics = learn.topicsOf(course)

  describe(`${course.slug}: structure`, () => {
    test('ids are unique across topics, problems and quiz items', () => {
      const seen = new Set<string>()
      const add = (id: string, what: string) => {
        assert.ok(!seen.has(id), `duplicate ${what} id: ${id}`)
        seen.add(id)
      }
      for (const { topic } of topics) {
        for (const p of topic.problems) add(`p:${p.id}`, 'problem')
        const quiz = [...topic.assessment.quiz, ...Object.values(topic.steps).flat().filter((b) => b.t === 'quiz').map((b) => (b as { item: { id: string } }).item)]
        for (const q of quiz) add(`q:${q.id}`, 'quiz')
      }
    })

    for (const { topic } of topics) {
      test(`${topic.id}: prerequisites, steps, quiz answers, problems`, () => {
        for (const pre of topic.prerequisites) assert.ok(ids.has(pre), `${topic.id}: unknown prerequisite ${pre}`)
        for (const s of ['understand', 'logic', 'java', 'complexity'] as const) assert.ok((topic.steps[s] ?? []).length > 0, `${topic.id}: step ${s} is empty`)
        assert.ok(topic.objectives.length >= 3 && topic.takeaways.length >= 3 && topic.mistakes.length >= 3, `${topic.id}: objectives, takeaways and mistakes`)
        const quiz = [...topic.assessment.quiz, ...Object.values(topic.steps).flat().filter((b) => b.t === 'quiz').map((b) => (b as { item: import('../lib/learn/types.ts').QuizItem }).item)]
        for (const q of quiz) {
          if (q.kind === 'choice') assert.ok(q.answer >= 0 && q.answer < q.options.length, `${q.id}: answer out of range`)
          if (q.kind === 'multi') assert.ok(q.answers.length > 0 && q.answers.every((a) => a >= 0 && a < q.options.length), `${q.id}: answers out of range`)
          if (q.kind === 'order') assert.ok(q.items.length >= 2, `${q.id}: nothing to order`)
          assert.ok(q.why.length > 10, `${q.id}: explain the answer`)
        }
        assert.ok(topic.assessment.quiz.length >= 4, `${topic.id}: the assessment needs at least 4 questions`)
        for (const id of topic.assessment.problems) assert.ok(topic.problems.some((p) => p.id === id), `${topic.id}: assessment problem ${id} not in the topic`)
        const lang = course.lang ?? 'java'
        const codeBlocks = Object.values(topic.steps).flat().filter((b) => b.t === 'java' || b.t === 'python')
        if (lang === 'python') assert.ok(codeBlocks.every((b) => b.t === 'python'), `${topic.id}: a Python course shows Python, not Java`)
        if (lang === 'java') assert.ok(codeBlocks.every((b) => b.t === 'java'), `${topic.id}: a Java course shows Java, not Python`)
        if (lang === 'design') {
          assert.equal(codeBlocks.filter((b) => (b as { runnable?: boolean }).runnable !== false).length, 0, `${topic.id}: a design course has no runnable code`)
          assert.ok(topic.design, `${topic.id}: needs a design exercise`)
          assert.ok(topic.design!.prompt.length > 40, `${topic.id}: the exercise needs a real prompt`)
          assert.ok(topic.design!.checklist.length >= 5, `${topic.id}: the checklist needs at least 5 points`)
          assert.equal(topic.problems.length, 0, `${topic.id}: design topics have no coding problems`)
        }
        if (lang === 'python') for (const p of topic.problems) assert.match(p.starter, new RegExp(`class Solution:[\\s\\S]*def ${p.method.name}\\(self`), `${p.id}: the starter defines Solution.${p.method.name}`)
        for (const p of topic.problems) {
          assert.ok(p.tests.some((t) => t.sample), `${p.id}: needs a sample test`)
          assert.ok(p.tests.length >= 5, `${p.id}: needs at least 5 tests`)
          assert.equal(p.hints.length, 3, `${p.id}: three hints`)
          assert.ok(p.approaches.length >= 1, `${p.id}: needs a solution`)
          for (const t of p.tests) assert.equal(t.args.length, p.method.params.length, `${p.id}: a test has the wrong number of arguments`)
        }
      })
    }
  })

  // Each check is its own javac + java run, so they run side by side. LEARN_TOPICS=a,b checks only those topics.
  const only = process.env.LEARN_TOPICS?.split(',').map((s) => s.trim()).filter(Boolean)
  if ((course.lang ?? 'java') === 'python') {
    describe(`${course.slug}: Python, on the Python installed here`, { concurrency: 6 }, () => {
      for (const { topic } of topics) {
        if (only && !only.includes(topic.id)) continue
        const blocks = Object.values(topic.steps).flat()
        for (const [i, b] of blocks.entries()) {
          if (b.t !== 'python' || b.expect === undefined) continue
          test(`${topic.id}: example ${i + 1} (${b.title ?? 'code'}) prints what the lesson says`, async (t) => {
            if (!python) return t.skip('no Python')
            const r = await runPython(b.code)
            assert.equal(r.compileErrors, undefined, JSON.stringify(r.compileErrors))
            assert.equal(r.crashed, undefined, r.stderr.slice(0, 400))
            assert.equal(r.stdout.replace(/\r/g, '').trim(), (b.expect ?? '').trim())
          })
        }
        const outputs = [...topic.assessment.quiz, ...blocks.filter((b) => b.t === 'quiz').map((b) => (b as { item: import('../lib/learn/types.ts').QuizItem }).item)]
          .filter((q) => q.kind === 'output' && q.code.trim())
        for (const q of outputs) {
          test(`${topic.id}: "${q.id}" has the right answer`, async (t) => {
            if (!python) return t.skip('no Python')
            const r = await runPython((q as { code: string }).code)
            assert.equal(r.compileErrors, undefined, JSON.stringify(r.compileErrors))
            assert.equal(r.crashed, undefined, r.stderr.slice(0, 400))
            assert.equal(r.stdout.replace(/\r/g, '').trim(), (q as { answer: string }).answer.trim())
          })
        }
        for (const p of topic.problems) {
          for (const a of p.approaches) {
            test(`${p.id}: "${a.title}" passes every test`, async (t) => {
              if (!python) return t.skip('no Python')
              const marker = newMarker()
              const r = await runPython(buildPyProgram(p, a.code, p.tests, marker).source, { timeoutMs: 20_000 })
              const j = judge(p, p.tests, marker, r)
              const bad = j.cases.filter((c) => c.status !== 'pass').map((c) => `test ${c.index + 1}: ${c.status} got ${JSON.stringify(c.got)} ${c.error ?? ''} expected ${JSON.stringify(p.tests[c.index].expect)}`)
              assert.equal(j.verdict, 'accepted', `${j.message ?? ''} ${bad.join('; ')} ${r.stderr.slice(0, 400)}`)
            })
          }
          test(`${p.id}: the starter runs`, async (t) => {
            if (!python) return t.skip('no Python')
            const marker = newMarker()
            const r = await runPython(buildPyProgram(p, p.starter, p.tests.slice(0, 1), marker).source)
            const j = judge(p, p.tests.slice(0, 1), marker, r)
            assert.notEqual(j.verdict, 'compile', j.message)
          })
        }
      }
    })
  }

  if ((course.lang ?? 'java') === 'java') describe(`${course.slug}: Java, on a real JDK`, { concurrency: 6 }, () => {
    for (const { topic } of topics) {
      if (only && !only.includes(topic.id)) continue
      const blocks = Object.values(topic.steps).flat()
      for (const [i, b] of blocks.entries()) {
        if (b.t !== 'java' || b.expect === undefined) continue
        test(`${topic.id}: example ${i + 1} (${b.title ?? 'code'}) prints what the lesson says`, async (t) => {
          if (!jdk) return t.skip('no JDK')
          const r = await runJdk({ source: b.code, fileName: `${mainName(b.code)}.java`, mainClass: mainName(b.code) })
          assert.deepEqual(r.compileErrors, undefined, JSON.stringify(r.compileErrors))
          assert.equal(r.stdout.replace(/\r/g, '').trim(), (b.expect ?? '').trim())
        })
      }
      const outputs = [...topic.assessment.quiz, ...blocks.filter((b) => b.t === 'quiz').map((b) => (b as { item: import('../lib/learn/types.ts').QuizItem }).item)]
        .filter((q) => q.kind === 'output' && q.code.trim())
      for (const q of outputs) {
        test(`${topic.id}: "${q.id}" has the right answer`, async (t) => {
          if (!jdk) return t.skip('no JDK')
          const code = wrapMain((q as { code: string }).code)
          const r = await runJdk({ source: code, fileName: `${mainName(code)}.java`, mainClass: mainName(code) })
          assert.equal(r.compileErrors, undefined, JSON.stringify(r.compileErrors))
          assert.equal(r.stdout.replace(/\r/g, '').trim(), (q as { answer: string }).answer.trim())
        })
      }
      for (const p of topic.problems) {
        for (const a of p.approaches) {
          test(`${p.id}: "${a.title}" passes every test`, async (t) => {
            if (!jdk) return t.skip('no JDK')
            const marker = newMarker()
            const prog = buildProgram(p, a.code, p.tests, 'jdk', marker)
            const r = await runJdk({ source: prog.source, fileName: prog.fileName, mainClass: prog.mainClass, timeoutMs: 20_000 })
            const j = judge(p, p.tests, marker, r)
            const bad = j.cases.filter((c) => c.status !== 'pass').map((c) => `test ${c.index + 1}: ${c.status} got ${JSON.stringify(c.got)} ${c.error ?? ''} expected ${JSON.stringify(p.tests[c.index].expect)}`)
            assert.equal(j.verdict, 'accepted', `${j.message ?? ''} ${bad.join('; ')} ${r.stderr.slice(0, 400)}`)
          })
        }
        test(`${p.id}: the starter compiles`, async (t) => {
          if (!jdk) return t.skip('no JDK')
          const marker = newMarker()
          const prog = buildProgram(p, p.starter, p.tests.slice(0, 1), 'jdk', marker)
          const r = await runJdk({ source: prog.source, fileName: prog.fileName, mainClass: prog.mainClass })
          assert.equal(r.compileErrors, undefined, JSON.stringify(r.compileErrors))
        })
      }
    }
  })
}
