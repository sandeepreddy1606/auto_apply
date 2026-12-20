/**
 * Load the interactive courses into the database:
 *
 *   npm run learn:seed
 *
 * Reads the authored courses (content/, via lib/learn/source.ts) and writes
 * them to the learn_courses, learn_topics and learn_problems tables
 * (lib/learn/catalog.ts), on whichever database the app uses (DATABASE_URL,
 * else the local SQLite file). Only rows whose source changed are written, so
 * it's safe to run any time; `npm run dev` runs it first. A production server
 * loads the courses its build exported instead (scripts/learn-export.ts).
 */
const { seedCourses } = await import('../lib/learn/catalog.ts')
const { SOURCE_COURSES } = await import('../lib/learn/source.ts')

const started = Date.now()
try {
  const r = await seedCourses(SOURCE_COURSES)
  const line = (name: string, c: { added: number; changed: number; removed: number; total: number }) =>
    `${c.total} ${name} (${c.added} added, ${c.changed} changed, ${c.removed} removed)`
  console.log(`[learn:seed] ${r.courses} courses · ${line('topics', r.topics)} · ${line('problems', r.problems)} · ${Date.now() - started} ms`)
  process.exit(0)
} catch (e) {
  console.error('[learn:seed] failed:', e)
  process.exit(1)
}

export {}
