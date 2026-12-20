/**
 * Write the authored courses (content/, via lib/learn/source.ts) to one JSON
 * file for the server to load into the database when it starts:
 *
 *   npm run learn:export        (runs before every `npm run build`)
 *
 * The production server (`node server.js` in Docker, or `npm start`) reads
 * build/learn-courses.json at startup and seeds the database from it
 * (lib/server/startup.ts), so a deploy brings its courses with it without
 * shipping the TypeScript sources. The file is a server artifact: it's
 * gitignored and never served (it isn't under public/).
 */
import fs from 'node:fs'
import path from 'node:path'

const { SOURCE_COURSES } = await import('../lib/learn/source.ts')
const { LEARN_EXPORT_PATH } = await import('../lib/learn/catalog.ts')

fs.mkdirSync(path.dirname(LEARN_EXPORT_PATH), { recursive: true })
fs.writeFileSync(LEARN_EXPORT_PATH, JSON.stringify({ exportedAt: new Date().toISOString(), courses: SOURCE_COURSES }))
console.log(`[learn:export] ${SOURCE_COURSES.length} courses → ${path.relative(process.cwd(), LEARN_EXPORT_PATH)} (${Math.round(fs.statSync(LEARN_EXPORT_PATH).size / 1024)} KB)`)
process.exit(0)

export {}
