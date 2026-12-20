/**
 * Numbered schema migrations for the career-page apply flow.
 *
 * Each migration runs once, inside the same driver the app uses, and is
 * recorded in `schema_migrations`. They're written to work on both SQLite and
 * Postgres: JSON is stored as TEXT, ids use the backend's auto-increment, and
 * column additions go through `addColumn`, which is idempotent on both.
 */

type Param = string | number | null
type Row = Record<string, unknown>

export interface MigrationDriver {
  all(sql: string, params?: Param[]): Promise<Row[]>
  run(sql: string, params?: Param[]): Promise<number>
}

interface Ctx {
  d: MigrationDriver
  pg: boolean
  pk: string
}

async function addColumn(ctx: Ctx, table: string, column: string, type: string): Promise<void> {
  if (ctx.pg) {
    await ctx.d.run(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${column} ${type}`)
    return
  }
  const cols = await ctx.d.all(`PRAGMA table_info(${table})`)
  if (!cols.some((c) => c.name === column)) {
    await ctx.d.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`)
  }
}

const MIGRATIONS: { id: number; name: string; up: (ctx: Ctx) => Promise<void> }[] = [
  {
    id: 1,
    name: 'jobs: descriptions, scoring, ATS metadata',
    async up(ctx) {
      for (const [col, type] of [
        ['ats_type', 'TEXT'],
        ['ats_token', 'TEXT'],
        ['priority', "TEXT DEFAULT 'normal'"],
      ] as const) {
        await addColumn(ctx, 'companies', col, type)
      }
      for (const [col, type] of [
        ['description_html', 'TEXT'],
        ['description_text', 'TEXT'],
        ['posted_at', 'TEXT'],
        ['ats_job_id', 'TEXT'],
        ['apply_url', 'TEXT'],
        ['match_score', 'INTEGER'],
        ['match_breakdown', 'TEXT'],
        ['jd_fetched_at', 'TEXT'],
        ['jd_error', 'TEXT'],
      ] as const) {
        await addColumn(ctx, 'company_jobs', col, type)
      }
      await ctx.d.run(
        'CREATE INDEX IF NOT EXISTS idx_company_jobs_score ON company_jobs(match_score)',
      )
    },
  },
  {
    id: 2,
    name: 'task queue + key/value',
    async up({ d, pk }) {
      await d.run(`CREATE TABLE IF NOT EXISTS tasks (
        id ${pk},
        type TEXT NOT NULL,
        lane TEXT NOT NULL DEFAULT 'default',
        payload TEXT,
        status TEXT NOT NULL DEFAULT 'queued',
        dedupe_key TEXT,
        run_after TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 3,
        locked_by TEXT,
        locked_at TEXT,
        last_error TEXT,
        result TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_tasks_claim ON tasks(status, lane, run_after)')
      await d.run('CREATE INDEX IF NOT EXISTS idx_tasks_dedupe ON tasks(dedupe_key, status)')
      await d.run(`CREATE TABLE IF NOT EXISTS kv (
        k TEXT PRIMARY KEY,
        v TEXT,
        updated_at TEXT NOT NULL
      )`)
    },
  },
  {
    id: 3,
    name: 'resume bases, fact overlay, versions',
    async up({ d, pk }) {
      await d.run(`CREATE TABLE IF NOT EXISTS resume_bases (
        id ${pk},
        name TEXT NOT NULL,
        latex TEXT NOT NULL,
        is_default INTEGER NOT NULL DEFAULT 0,
        dismissed TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`)
      await d.run(`CREATE TABLE IF NOT EXISTS resume_base_history (
        id ${pk},
        base_id INTEGER NOT NULL,
        latex TEXT NOT NULL,
        reason TEXT,
        created_at TEXT NOT NULL
      )`)
      await d.run(`CREATE TABLE IF NOT EXISTS fact_overlays (
        base_id INTEGER PRIMARY KEY,
        data TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`)
      await d.run(`CREATE TABLE IF NOT EXISTS resume_versions (
        id ${pk},
        base_id INTEGER NOT NULL,
        parent_id INTEGER,
        job_id INTEGER,
        session_id INTEGER,
        latex TEXT NOT NULL,
        pdf_path TEXT,
        page_count INTEGER,
        ats_report TEXT,
        guard_report TEXT,
        compile_log TEXT,
        llm_plan TEXT,
        llm_call_id INTEGER,
        generated_by TEXT NOT NULL DEFAULT 'user',
        status TEXT NOT NULL DEFAULT 'draft',
        hint TEXT,
        error TEXT,
        created_at TEXT NOT NULL
      )`)
      await d.run(
        'CREATE INDEX IF NOT EXISTS idx_resume_versions_session ON resume_versions(session_id)',
      )
    },
  },
  {
    id: 4,
    name: 'apply sessions, events, artifacts',
    async up({ d, pk }) {
      await d.run(`CREATE TABLE IF NOT EXISTS apply_sessions (
        id ${pk},
        job_id INTEGER NOT NULL,
        resume_version_id INTEGER,
        status TEXT NOT NULL DEFAULT 'created',
        ats_type TEXT,
        apply_url TEXT,
        fill_plan TEXT,
        jd_snapshot TEXT,
        error TEXT,
        attempts INTEGER NOT NULL DEFAULT 0,
        stage TEXT,
        stage_updated_at TEXT,
        notes TEXT,
        started_at TEXT NOT NULL,
        submitted_at TEXT,
        updated_at TEXT NOT NULL
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_apply_sessions_job ON apply_sessions(job_id)')
      await d.run(`CREATE TABLE IF NOT EXISTS application_events (
        id ${pk},
        session_id INTEGER NOT NULL,
        type TEXT NOT NULL,
        actor TEXT NOT NULL DEFAULT 'system',
        data TEXT,
        at TEXT NOT NULL
      )`)
      await d.run(
        'CREATE INDEX IF NOT EXISTS idx_events_session ON application_events(session_id, id)',
      )
      await d.run(`CREATE TABLE IF NOT EXISTS artifacts (
        id ${pk},
        session_id INTEGER NOT NULL,
        kind TEXT NOT NULL,
        path TEXT NOT NULL,
        step INTEGER,
        at TEXT NOT NULL
      )`)
    },
  },
  {
    id: 5,
    name: 'learning: answer bank, field mappings; llm call log',
    async up({ d, pk }) {
      await d.run(`CREATE TABLE IF NOT EXISTS answer_bank (
        id ${pk},
        question_norm TEXT NOT NULL,
        question_raw TEXT NOT NULL,
        answer TEXT NOT NULL,
        field_type TEXT NOT NULL DEFAULT 'text',
        ats_type TEXT,
        uses INTEGER NOT NULL DEFAULT 0,
        last_used_at TEXT,
        created_at TEXT NOT NULL
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_answer_bank_q ON answer_bank(question_norm)')
      await d.run(`CREATE TABLE IF NOT EXISTS field_mappings (
        id ${pk},
        ats_type TEXT NOT NULL,
        field_sig TEXT NOT NULL,
        label_norm TEXT NOT NULL,
        profile_key TEXT NOT NULL,
        uses INTEGER NOT NULL DEFAULT 0,
        last_used_at TEXT
      )`)
      await d.run(
        'CREATE INDEX IF NOT EXISTS idx_field_mappings_sig ON field_mappings(ats_type, field_sig)',
      )
      await d.run(`CREATE TABLE IF NOT EXISTS llm_calls (
        id ${pk},
        provider TEXT NOT NULL,
        purpose TEXT NOT NULL,
        input_hash TEXT NOT NULL,
        prompt TEXT,
        system_prompt TEXT,
        schema TEXT,
        output TEXT,
        status TEXT NOT NULL DEFAULT 'done',
        ok INTEGER NOT NULL DEFAULT 0,
        duration_ms INTEGER,
        error TEXT,
        at TEXT NOT NULL
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_llm_calls_hash ON llm_calls(input_hash)')
    },
  },
  {
    id: 6,
    name: 'accounts: users, sessions, one-time codes',
    async up({ d, pk }) {
      await d.run(`CREATE TABLE IF NOT EXISTS users (
        id ${pk},
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'owner',
        recovery_hash TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        password_changed_at TEXT,
        last_login_at TEXT
      )`)
      await d.run(`CREATE TABLE IF NOT EXISTS sessions (
        id ${pk},
        user_id INTEGER NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        remember INTEGER NOT NULL DEFAULT 0,
        user_agent TEXT,
        ip TEXT,
        created_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)')
      await d.run(`CREATE TABLE IF NOT EXISTS auth_codes (
        id ${pk},
        user_id INTEGER NOT NULL,
        purpose TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_auth_codes_user ON auth_codes(user_id, purpose)')
    },
  },
  {
    id: 7,
    name: 'companies: pause, scan scheduling and backoff',
    async up({ d }) {
      // paused: never scanned automatically; fail_count drives backoff;
      // next_scan_at is when the scheduler queues it next; scan_state is
      // 'queued' | 'scanning' | NULL so the page can show progress.
      for (const col of ['paused INTEGER NOT NULL DEFAULT 0', 'fail_count INTEGER NOT NULL DEFAULT 0', 'next_scan_at TEXT', 'scan_state TEXT']) {
        try {
          await d.run(`ALTER TABLE companies ADD COLUMN ${col}`)
        } catch {
          /* column exists (re-run) */
        }
      }
      try {
        await d.run('CREATE INDEX IF NOT EXISTS idx_company_jobs_title ON company_jobs(company_id, title)')
      } catch {
        /* optional */
      }
    },
  },
  {
    id: 8,
    name: 'jobs: filterable details read from each description',
    async up({ d }) {
      // Written when a job is scored (lib/jobs/store.ts rescoreJobs), so the
      // Jobs filters are plain column lookups.
      for (const col of [
        'exp_min REAL', 'exp_max REAL', 'work_mode TEXT', 'employment_type TEXT', 'seniority TEXT',
        'edu_level TEXT', 'skills TEXT', 'city TEXT', 'country TEXT', 'has_salary INTEGER', 'visa TEXT',
      ]) {
        try {
          await d.run(`ALTER TABLE company_jobs ADD COLUMN ${col}`)
        } catch {
          /* column exists (re-run) */
        }
      }
    },
  },
  {
    id: 9,
    name: 'telegram posts: message origin and career-page apply runs',
    async up({ d }) {
      // A Telegram post keeps where it came from (group, message, when it was
      // posted) and, for career-page links, the browser run that applies it.
      // That run is an apply_sessions row tied to the post (post_id) instead of
      // a scanned job, so Telegram jobs never show up in the career-page lists.
      const add = async (table: string, col: string) => {
        try {
          await d.run(`ALTER TABLE ${table} ADD COLUMN ${col}`)
        } catch {
          /* column exists (re-run) */
        }
      }
      for (const col of ['posted_at TEXT', 'tg_chat_id TEXT', 'tg_message_id INTEGER', 'session_id INTEGER']) await add('applications', col)
      await add('apply_sessions', 'post_id INTEGER')
      try {
        await d.run('CREATE INDEX IF NOT EXISTS idx_apply_sessions_post ON apply_sessions(post_id)')
      } catch {
        /* optional */
      }
    },
  },
  {
    id: 10,
    name: 'telegram posts: which file goes into each Google Form upload question',
    async up({ d }) {
      try {
        await d.run('ALTER TABLE applications ADD COLUMN form_files TEXT')
      } catch {
        /* column exists (re-run) */
      }
    },
  },
  {
    id: 11,
    name: 'ai calls: model, tokens and cost for the Claude API budget',
    async up({ d }) {
      for (const col of ['model TEXT', 'input_tokens INTEGER', 'output_tokens INTEGER', 'cost_usd REAL']) {
        try {
          await d.run(`ALTER TABLE llm_calls ADD COLUMN ${col}`)
        } catch {
          /* column exists (re-run) */
        }
      }
      await d.run('CREATE INDEX IF NOT EXISTS idx_llm_calls_at ON llm_calls(at)')
    },
  },
  {
    id: 12,
    name: 'accounts: every row belongs to a user',
    async up({ d, pg }) {
      // Existing data belongs to the owner (the first account), or to user 1 on
      // an install that has no account yet (the first sign-up gets id 1).
      const owner = Number((await d.all('SELECT MIN(id) AS id FROM users'))[0]?.id ?? 0) || 1
      for (const t of USER_TABLES) {
        try {
          await d.run(`ALTER TABLE ${t} ADD COLUMN user_id INTEGER`)
        } catch {
          /* column exists (re-run) */
        }
        await d.run(`UPDATE ${t} SET user_id = ? WHERE user_id IS NULL`, [owner])
        await d.run(`CREATE INDEX IF NOT EXISTS idx_${t}_user ON ${t}(user_id)`)
      }

      // A careers page is unique per user, not globally: two people can watch Stripe.
      if (pg) {
        await d.run('ALTER TABLE companies DROP CONSTRAINT IF EXISTS companies_career_url_key')
      } else {
        const row = (await d.all("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'companies'"))[0]
        const ddl = String(row?.sql ?? '')
        if (/career_url\s+TEXT\s+NOT\s+NULL\s+UNIQUE/i.test(ddl)) {
          const fresh = ddl
            .replace(/career_url\s+TEXT\s+NOT\s+NULL\s+UNIQUE/i, 'career_url TEXT NOT NULL')
            .replace(/CREATE TABLE\s+(IF NOT EXISTS\s+)?"?companies"?/i, 'CREATE TABLE companies_rebuild')
          await d.run('DROP TABLE IF EXISTS companies_rebuild')
          await d.run(fresh)
          await d.run('INSERT INTO companies_rebuild SELECT * FROM companies')
          await d.run('DROP TABLE companies')
          await d.run('ALTER TABLE companies_rebuild RENAME TO companies')
          await d.run('CREATE INDEX IF NOT EXISTS idx_companies_user ON companies(user_id)')
        }
      }
      await d.run('CREATE UNIQUE INDEX IF NOT EXISTS idx_companies_user_url ON companies(user_id, career_url)')

      // Per-user keys in the kv table get the owner's prefix; server keys stay as they are.
      const keys = (await d.all('SELECT k FROM kv')).map((r) => String(r.k))
      for (const k of keys) {
        if (isSystemKey(k) || /^u\d+:/.test(k)) continue
        await d.run('UPDATE kv SET k = ? WHERE k = ?', [`u${owner}:${k}`, k])
      }
    },
  },
  {
    id: 13,
    name: 'interviews: one row per mock interview, with status, times and score',
    async up({ d }) {
      // The columns are what the history list filters and sorts on; the whole
      // session (transcript, debrief, settings) is the JSON in `data`. Rows are
      // imported from the old per-user kv list the first time each user's
      // interviews are read (lib/interviews/store.ts).
      await d.run(`CREATE TABLE IF NOT EXISTS interview_sessions (
        id TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        kind TEXT NOT NULL,
        topic TEXT NOT NULL,
        mode TEXT,
        status TEXT NOT NULL,
        end_reason TEXT,
        created_at TEXT NOT NULL,
        started_at TEXT NOT NULL,
        deadline_at TEXT,
        ended_at TEXT,
        last_seen_at TEXT,
        score REAL,
        verdict TEXT,
        job_title TEXT,
        data TEXT NOT NULL
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_interviews_user_created ON interview_sessions(user_id, created_at)')
      await d.run('CREATE INDEX IF NOT EXISTS idx_interviews_user_status ON interview_sessions(user_id, status)')
      await d.run('CREATE INDEX IF NOT EXISTS idx_interviews_user_kind ON interview_sessions(user_id, kind)')
    },
  },
  {
    id: 14,
    name: 'interviews: integrity events (append-only)',
    async up({ d, pk }) {
      // What was observed during an interview (focus lost, a paste blocked, a
      // face missing…), from the browser or the server. Never edited or
      // deleted by the app; (session_id, event_id) makes a re-sent batch harmless.
      await d.run(`CREATE TABLE IF NOT EXISTS interview_events (
        id ${pk},
        session_id TEXT NOT NULL,
        user_id INTEGER NOT NULL,
        event_id TEXT NOT NULL,
        category TEXT NOT NULL,
        type TEXT NOT NULL,
        severity TEXT NOT NULL,
        source TEXT NOT NULL,
        started_at TEXT NOT NULL,
        ended_at TEXT,
        duration_ms INTEGER,
        confidence REAL,
        details TEXT,
        received_at TEXT NOT NULL
      )`)
      await d.run('CREATE UNIQUE INDEX IF NOT EXISTS idx_interview_events_once ON interview_events(session_id, event_id)')
      await d.run('CREATE INDEX IF NOT EXISTS idx_interview_events_session ON interview_events(session_id, started_at)')
    },
  },
  {
    id: 15,
    name: 'learning: topic progress, attempts and daily activity for the interactive courses',
    async up({ d, pk }) {
      // Per user and topic: steps finished, best assessment score, when it was
      // mastered and when it is next due for review (lib/learn/mastery.ts).
      await d.run(`CREATE TABLE IF NOT EXISTS learn_progress (
        user_id INTEGER NOT NULL,
        course TEXT NOT NULL,
        topic_id TEXT NOT NULL,
        steps TEXT NOT NULL DEFAULT '[]',
        quiz_best REAL,
        mastered_at TEXT,
        review_step INTEGER NOT NULL DEFAULT 0,
        next_review_at TEXT,
        last_seen_at TEXT,
        PRIMARY KEY (user_id, course, topic_id)
      )`)
      // Every quiz answer and problem submission: the verdict, never the code.
      await d.run(`CREATE TABLE IF NOT EXISTS learn_attempts (
        id ${pk},
        user_id INTEGER NOT NULL,
        course TEXT NOT NULL,
        topic_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        item_id TEXT NOT NULL,
        ok INTEGER NOT NULL,
        score REAL,
        verdict TEXT,
        error_kind TEXT,
        hints INTEGER NOT NULL DEFAULT 0,
        revealed INTEGER NOT NULL DEFAULT 0,
        concepts TEXT NOT NULL DEFAULT '[]',
        difficulty TEXT,
        at TEXT NOT NULL
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_learn_attempts_user ON learn_attempts(user_id, course, at)')
      // Time actually spent learning, per local day (streaks and stats).
      await d.run(`CREATE TABLE IF NOT EXISTS learn_activity (
        user_id INTEGER NOT NULL,
        course TEXT NOT NULL,
        day TEXT NOT NULL,
        active_ms INTEGER NOT NULL DEFAULT 0,
        items INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, course, day)
      )`)
    },
  },
  {
    id: 16,
    name: 'landing page: enquiries from companies (the "For companies" form)',
    async up({ d, pk }) {
      // Not user data: one list for the whole site, read by the owner only.
      await d.run(`CREATE TABLE IF NOT EXISTS contact_requests (
        id ${pk},
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        company TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT '',
        topics TEXT NOT NULL DEFAULT '[]',
        size TEXT NOT NULL DEFAULT '',
        message TEXT NOT NULL DEFAULT '',
        ip TEXT,
        user_agent TEXT,
        created_at TEXT NOT NULL,
        handled_at TEXT
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_contact_requests_created ON contact_requests(created_at)')
    },
  },
  {
    id: 17,
    name: 'learning: the interactive courses themselves (courses, topics, problems) and revealed solutions',
    async up({ d }) {
      // Not user data: one copy for the whole site, written by `npm run learn:seed`
      // (lib/learn/catalog.ts) and read by /api/learn. JSON is stored as TEXT.
      // `source_hash` is the hash of what the seed last wrote, so a re-seed only
      // touches rows whose source changed; `version` changes whenever anything in
      // the course does, so the server's cached copy knows to reload.
      await d.run(`CREATE TABLE IF NOT EXISTS learn_courses (
        slug TEXT PRIMARY KEY,
        position INTEGER NOT NULL,
        lang TEXT NOT NULL,
        title TEXT NOT NULL,
        short TEXT NOT NULL,
        description TEXT NOT NULL,
        level TEXT NOT NULL,
        structure TEXT NOT NULL,
        source_hash TEXT NOT NULL,
        version TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`)
      // One row per topic: the lesson, its quizzes and design exercise (body), without its problems.
      await d.run(`CREATE TABLE IF NOT EXISTS learn_topics (
        course TEXT NOT NULL,
        id TEXT NOT NULL,
        position INTEGER NOT NULL,
        module_id TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        source_hash TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (course, id)
      )`)
      // One row per coding problem: statement, every test, hints and solutions.
      await d.run(`CREATE TABLE IF NOT EXISTS learn_problems (
        course TEXT NOT NULL,
        id TEXT NOT NULL,
        topic_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        title TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        body TEXT NOT NULL,
        source_hash TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (course, id)
      )`)
      await d.run('CREATE INDEX IF NOT EXISTS idx_learn_topics_order ON learn_topics(course, position)')
      await d.run('CREATE INDEX IF NOT EXISTS idx_learn_problems_topic ON learn_problems(course, topic_id, position)')
      // Solutions a learner has opened (per problem, or a design checklist): a
      // problem solved after this doesn't count as solved without help.
      await d.run(`CREATE TABLE IF NOT EXISTS learn_reveals (
        user_id INTEGER NOT NULL,
        course TEXT NOT NULL,
        item_id TEXT NOT NULL,
        at TEXT NOT NULL,
        PRIMARY KEY (user_id, course, item_id)
      )`)
    },
  },
]

/** Tables whose rows belong to one user. */
export const USER_TABLES = [
  'companies', 'company_jobs', 'resume_bases', 'resume_base_history', 'fact_overlays', 'resume_versions',
  'apply_sessions', 'application_events', 'artifacts', 'answer_bank', 'field_mappings', 'tasks', 'llm_calls',
] as const

/** kv keys that belong to the server, not to a user. */
export function isSystemKey(k: string): boolean {
  return k === 'worker.heartbeat' || k === 'llm.last_test' || k === 'cascade.stats' || k.startsWith('install:') || k.startsWith('sys:')
}

export async function runMigrations(d: MigrationDriver, pg: boolean): Promise<number[]> {
  const pk = pg ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT'
  await d.run(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    applied_at TEXT NOT NULL
  )`)
  const done = new Set((await d.all('SELECT id FROM schema_migrations')).map((r) => Number(r.id)))
  const applied: number[] = []
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue
    await m.up({ d, pg, pk })
    // '?' placeholders: the app's driver translates them for postgres.
    await d.run('INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)', [
      m.id,
      m.name,
      new Date().toISOString(),
    ])
    applied.push(m.id)
  }
  return applied
}

export const MIGRATION_COUNT = MIGRATIONS.length
