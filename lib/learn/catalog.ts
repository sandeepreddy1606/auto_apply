/**
 * The interactive courses, in the database (migration 17). Server only.
 *
 *   learn_courses    one row per course: its details and structure (parts,
 *                    modules, topic order, planned topics)
 *   learn_topics     one row per topic: the lesson, quizzes and design exercise
 *   learn_problems   one row per coding problem: statement, every test, hints
 *                    and solutions
 *
 * `seedCourses` writes the authored courses (lib/learn/source.ts) into those
 * tables, touching only rows whose source changed. `loadCourse` reads a course
 * back as a whole `LearnCourse`, cached in memory until its `version` changes.
 * The browser never gets these rows directly: /api/learn sends the
 * projections in lib/learn/public.ts.
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

import { parseJson, sql } from '@/lib/server/db'
import { ROOT_DIR } from '@/lib/server/paths'

import type { LearnCourse, LModule, Part, Problem, Topic } from './types'

/** A course's structure as stored: parts and modules with topic ids, not topics. */
type Structure = (Omit<Part, 'modules'> & { modules: (Omit<LModule, 'topics'> & { topics: string[] })[] })[]

const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 32)

// ---------- writing ----------

export interface SeedReport {
  courses: number
  topics: { added: number; changed: number; removed: number; total: number }
  problems: { added: number; changed: number; removed: number; total: number }
}

type Writer = { all: typeof sql.all; run: typeof sql.run }

async function sync(
  b: Writer, table: 'learn_topics' | 'learn_problems', course: string,
  rows: { id: string; cols: Record<string, string | number>; body: string }[],
  count: SeedReport['topics'], now: string,
): Promise<string[]> {
  const have = new Map((await b.all(`SELECT id, source_hash FROM ${table} WHERE course = ?`, [course])).map((r) => [String(r.id), String(r.source_hash)]))
  const hashes: string[] = []
  for (const r of rows) {
    const h = hash(JSON.stringify(r.cols) + r.body)
    hashes.push(h)
    count.total += 1
    if (have.get(r.id) === h) continue
    const names = Object.keys(r.cols)
    const values = Object.values(r.cols)
    if (have.has(r.id)) {
      count.changed += 1
      await b.run(
        `UPDATE ${table} SET ${names.map((n) => `${n} = ?`).join(', ')}, body = ?, source_hash = ?, updated_at = ? WHERE course = ? AND id = ?`,
        [...values, r.body, h, now, course, r.id],
      )
    } else {
      count.added += 1
      await b.run(
        `INSERT INTO ${table} (course, id, ${names.join(', ')}, body, source_hash, updated_at) VALUES (?, ?, ${names.map(() => '?').join(', ')}, ?, ?, ?)`,
        [course, r.id, ...values, r.body, h, now],
      )
    }
  }
  const keep = new Set(rows.map((r) => r.id))
  for (const id of have.keys()) {
    if (keep.has(id)) continue
    count.removed += 1
    await b.run(`DELETE FROM ${table} WHERE course = ? AND id = ?`, [course, id])
  }
  return hashes
}

/**
 * Write courses into the database. Rows whose source is unchanged are left
 * alone; topics and problems no longer in a course are removed from it.
 * Courses not in `courses` are left as they are.
 */
export async function seedCourses(courses: LearnCourse[]): Promise<SeedReport> {
  const report: SeedReport = {
    courses: courses.length,
    topics: { added: 0, changed: 0, removed: 0, total: 0 },
    problems: { added: 0, changed: 0, removed: 0, total: 0 },
  }
  const now = sql.nowIso()
  await sql.tx(async (b) => {
    for (const [position, c] of courses.entries()) {
      const structure: Structure = c.parts.map((p) => ({
        ...p,
        modules: p.modules.map((m) => ({ ...m, topics: m.topics.map((t) => t.id) })),
      }))
      const topics: { id: string; cols: Record<string, string | number>; body: string }[] = []
      const problems: typeof topics = []
      let tp = 0
      for (const part of c.parts) {
        for (const m of part.modules) {
          for (const t of m.topics) {
            const { problems: ps, ...lesson } = t
            topics.push({ id: t.id, cols: { position: tp++, module_id: m.id, title: t.title }, body: JSON.stringify(lesson) })
            ps.forEach((p, i) => problems.push({ id: p.id, cols: { topic_id: t.id, position: i, title: p.title, difficulty: p.difficulty }, body: JSON.stringify(p) }))
          }
        }
      }
      const th = await sync(b, 'learn_topics', c.slug, topics, report.topics, now)
      const ph = await sync(b, 'learn_problems', c.slug, problems, report.problems, now)
      const head = { lang: c.lang ?? 'java', title: c.title, short: c.short, description: c.description, level: c.level, structure: JSON.stringify(structure) }
      const sourceHash = hash(JSON.stringify(head))
      const version = hash([sourceHash, ...th, ...ph].join('|'))
      const cur = (await b.all('SELECT source_hash, version FROM learn_courses WHERE slug = ?', [c.slug]))[0]
      if (!cur) {
        await b.run(
          'INSERT INTO learn_courses (slug, position, lang, title, short, description, level, structure, source_hash, version, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [c.slug, position, head.lang, head.title, head.short, head.description, head.level, head.structure, sourceHash, version, now],
        )
      } else if (cur.version !== version || cur.source_hash !== sourceHash) {
        await b.run(
          'UPDATE learn_courses SET position = ?, lang = ?, title = ?, short = ?, description = ?, level = ?, structure = ?, source_hash = ?, version = ?, updated_at = ? WHERE slug = ?',
          [position, head.lang, head.title, head.short, head.description, head.level, head.structure, sourceHash, version, now, c.slug],
        )
      } else {
        await b.run('UPDATE learn_courses SET position = ? WHERE slug = ?', [position, c.slug])
      }
    }
  })
  return report
}

/** Where `npm run learn:export` writes the courses for the production server (scripts/learn-export.ts). */
export const LEARN_EXPORT_PATH = path.join(/* turbopackIgnore: true */ ROOT_DIR, 'build', 'learn-courses.json')

/** Seed from the exported file, if this build has one. Returns null when there's no file. */
export async function seedFromExport(file = LEARN_EXPORT_PATH): Promise<SeedReport | null> {
  if (!fs.existsSync(file)) return null
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { courses?: LearnCourse[] }
  if (!Array.isArray(data.courses) || !data.courses.length) return null
  return seedCourses(data.courses)
}

// ---------- reading ----------

const CACHE_KEY = Symbol.for('kadamly.learn.catalog')
type Cache = Map<string, { version: string; course: LearnCourse }>
const cache = (): Cache => {
  const g = globalThis as typeof globalThis & { [CACHE_KEY]?: Cache }
  return (g[CACHE_KEY] ??= new Map())
}

async function readCourse(row: Record<string, unknown>): Promise<LearnCourse> {
  const slug = String(row.slug)
  const [topicRows, problemRows] = await Promise.all([
    sql.all('SELECT id, body FROM learn_topics WHERE course = ? ORDER BY position', [slug]),
    sql.all('SELECT topic_id, body FROM learn_problems WHERE course = ? ORDER BY topic_id, position', [slug]),
  ])
  const problems = new Map<string, Problem[]>()
  for (const r of problemRows) {
    const p = parseJson<Problem>(r.body)
    if (!p) continue
    const k = String(r.topic_id)
    problems.set(k, [...(problems.get(k) ?? []), p])
  }
  const topics = new Map<string, Topic>()
  for (const r of topicRows) {
    const t = parseJson<Omit<Topic, 'problems'>>(r.body)
    if (t) topics.set(String(r.id), { ...t, problems: problems.get(String(r.id)) ?? [] })
  }
  const structure = parseJson<Structure>(row.structure) ?? []
  return {
    slug,
    lang: String(row.lang) as LearnCourse['lang'],
    title: String(row.title),
    short: String(row.short),
    description: String(row.description),
    level: String(row.level),
    parts: structure.map((p) => ({
      ...p,
      modules: p.modules.map((m) => ({ ...m, topics: m.topics.map((id) => topics.get(id)).filter((t): t is Topic => Boolean(t)) })),
    })),
  }
}

/** A whole course, or null if there's no such course in the database. */
export async function loadCourse(slug: string): Promise<LearnCourse | null> {
  const row = await sql.one('SELECT * FROM learn_courses WHERE slug = ?', [slug])
  if (!row) return null
  const hit = cache().get(slug)
  if (hit && hit.version === row.version) return hit.course
  const course = await readCourse(row)
  cache().set(slug, { version: String(row.version), course })
  return course
}

/** Every course, in the order the Courses page lists them. */
export async function listCourses(): Promise<LearnCourse[]> {
  const rows = await sql.all('SELECT slug FROM learn_courses ORDER BY position, slug')
  const out = await Promise.all(rows.map((r) => loadCourse(String(r.slug))))
  return out.filter((c): c is LearnCourse => Boolean(c))
}

/** Forget the cached courses (tests; after editing rows by hand without changing `version`). */
export function clearCourseCache(): void {
  cache().clear()
}
