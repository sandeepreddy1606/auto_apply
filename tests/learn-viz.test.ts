/**
 * The animations can't drift from the code beside them: every tracer is run
 * on its default input and on random ones, every step must point at a real
 * line of its Java, and the Java itself is compiled on a real JDK and must
 * end in the same state as the tracer.
 */
import assert from 'node:assert/strict'
import { before, describe, test } from 'node:test'

const { TRACERS } = await import('../lib/learn/viz/tracers.ts')
const { javaOf, linesOf } = await import('../lib/learn/viz/index.ts')
const { hasJdk, runJdk } = await import('../lib/learn/jdk.ts')

let jdk = false
before(async () => {
  jdk = await hasJdk()
})

/** A small deterministic random generator, so failures can be reproduced. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) / 4294967296
  }
}

type Input = { array?: number[]; target?: number; n?: number }
function randomInput(t: (typeof TRACERS)[string], r: () => number): Input {
  const lim = t.limits
  if (t.input === 'number') return { n: 1 + Math.floor(r() * (lim.maxN ?? 6)) }
  const len = 1 + Math.floor(r() * ((lim.maxLength ?? 8) - 1))
  const lo = lim.minValue ?? 0
  const hi = lim.maxValue ?? 99
  const array = Array.from({ length: len }, () => lo + Math.floor(r() * (hi - lo + 1)))
  return t.input === 'array-target' ? { array, target: r() < 0.6 ? array[Math.floor(r() * len)] : lo + Math.floor(r() * (hi - lo + 1)) } : { array }
}

for (const t of Object.values(TRACERS)) {
  describe(`viz: ${t.title}`, () => {
    const lines = javaOf(t.java).split('\n').length
    const inputs: Input[] = [t.defaults, ...Array.from({ length: 6 }, (_, i) => randomInput(t, rng(1234 + i * 7919)))]

    test('every step points at a real line, says what happens, and the marks are all defined', () => {
      const marks = linesOf(t.java)
      assert.ok(Object.keys(marks).length >= 2, 'mark the lines the steps point at')
      for (const input of inputs) {
        const steps = t.trace(input)
        assert.ok(steps.length > 0)
        for (const s of steps) {
          assert.ok(s.line >= 1 && s.line <= lines, `line ${s.line} of ${lines}`)
          assert.ok(s.text.length > 5)
        }
      }
    })

    if (t.input === 'array') {
      test('it ends sorted, with the same values', () => {
        for (const input of inputs) {
          const last = t.trace(input).at(-1)!.state
          assert.equal(last.kind, 'array')
          const want = [...(input.array ?? [])].sort((x, y) => x - y)
          assert.deepEqual((last as { values: number[] }).values, want)
        }
      })
    }

    test('the Java beside it, run on a JDK, ends where the animation does', async (c) => {
      if (!jdk) return c.skip('no JDK')
      for (const input of inputs.slice(0, 4)) {
        const { main, expect } = t.check(input)
        const r = await runJdk({ source: main, fileName: 'Main.java', mainClass: 'Main' })
        assert.equal(r.compileErrors, undefined, JSON.stringify(r.compileErrors))
        assert.equal(r.stdout.trim(), expect, `input ${JSON.stringify(input)}`)
      }
    })
  })
}
