'use client'

/**
 * A course's home. Top: where you are in the course and what's next (from
 * your actual results), with a peek at the topic's animation; beside it,
 * today's goal and streak, the daily problem, and strong and weak spots.
 * Then the course path: a map of every module, and the parts as a timeline
 * with each module, topic and checkpoint in order, ending at the finish line.
 */
import { use, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import { useOutline } from '@/components/learn/useCourse'
import { useActiveTime, useLearn } from '@/components/learn/useLearn'
import type { LearnSummary } from '@/components/learn/useLearn'
import { ArrowRightIcon, CheckIcon, ChevronLeft, ChevronRight, ClockIcon, CodeIcon, SparkIcon, TargetIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { localDay } from '@/lib/courses'
import { courseCounts, topicsOf } from '@/lib/learn'
import type { CourseLang, StepId, TopicRef as Ref } from '@/lib/learn'
import type { CourseOutline as LearnCourse, ModuleOutline as LModule, PartOutline as Part, TopicHead as Topic } from '@/lib/learn/public'
import { ERROR_HELP } from '@/lib/learn/harness'
import { PY_ERROR_HELP } from '@/lib/learn/pyharness'
import { stepsOf } from '@/lib/learn/mastery'
import { STAGES, stagesOf } from '@/lib/learn/stages'
import type { ArrayState } from '@/lib/learn/viz'
import { TRACERS } from '@/lib/learn/viz/tracers'

/** Planned topics have no length yet; about 20 minutes each is the estimate. */
const MIN_PER_TOPIC = 20
const ANSWERS_FOR_SPOTS = 5
const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const GOALS = [10, 15, 20, 30, 45, 60]

/** What each part of the Java course covers, in a line (other courses say it in their data). */
const PART_SUMMARY: Record<string, string> = {
  foundations: 'Your first Java program, the language features DSA needs, and how to measure code.',
  core: 'The structures and techniques behind most interview questions.',
  'trees-graphs': 'Hierarchies, networks and the traversals that explore them.',
  design: 'Greedy choices, dynamic programming and thinking in bits.',
  advanced: 'Advanced structures, string and number algorithms, and interview practice.',
}
/** Part names short enough for the module map. */
const PART_SHORT: Record<string, string> = { core: 'Core structures', 'trees-graphs': 'Trees & graphs', design: 'Design', advanced: 'Advanced' }


const pad = (n: number) => String(n).padStart(2, '0')
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const duration = (min: number) => (min >= 60 ? `${Math.round((min / 60) * 10) / 10} h` : `${min} min`)

type Summary = LearnSummary | null
type TopicRef = Ref<Topic>
type Go = (topic?: string, problem?: string, step?: string) => void
type Item = { id: string; title: string; topic?: Topic }

/** A module's topics in teaching order: the planned order, with written topics in their place. */
function itemsOf(m: LModule): Item[] {
  const byId = new Map(m.topics.map((t) => [t.id, t]))
  const out: Item[] = (m.planned ?? []).map((p) => ({ id: p.id, title: byId.get(p.id)?.title ?? p.title, topic: byId.get(p.id) }))
  for (const t of m.topics) if (!out.some((x) => x.id === t.id)) out.push({ id: t.id, title: t.title, topic: t })
  return out
}

function moduleDone(m: LModule, s: Summary) {
  const items = itemsOf(m)
  return items.length > 0 && items.every((x) => x.topic && s?.topics[x.id]?.mastered)
}

/** Progress through a topic's steps, by group, and the minutes left. */
function progressOf(t: Topic, s: Summary, lang?: CourseLang) {
  const steps = stepsOf(t)
  // The ten steps grouped into the stages the topic page shows (lib/learn/stages), named for this course.
  const GROUPS: { label: string; chip: string; steps: StepId[] }[] = STAGES.map((g) => stagesOf(t, lang).find((x) => x.id === g.id) ?? g)
  const mastered = Boolean(s?.topics[t.id]?.mastered)
  const done = new Set<string>(s?.rows[t.id]?.steps ?? [])
  const isDone = (x: StepId) => done.has(x) || (x === 'master' && mastered)
  const groups = GROUPS.map((g) => {
    const mine = g.steps.filter((x) => steps.includes(x))
    return { ...g, total: mine.length, done: mine.filter(isDone).length }
  }).filter((g) => g.total > 0)
  const current = groups.findIndex((g) => g.done < g.total)
  const doneN = steps.filter(isDone).length
  const left = Math.max(0, Math.round(t.minutes * (1 - doneN / steps.length)))
  const started = doneN > 0 || s?.topics[t.id]?.status === 'learning'
  const nextStep = steps.find((x) => !isDone(x))
  return { groups, current, left, started, mastered, nextStep }
}

/** The four chips on a topic row: Read, Watch, Code, Quiz. */
function chipsOf(p: ReturnType<typeof progressOf>) {
  const chips: { label: string; total: number; done: number; idx: number[] }[] = []
  p.groups.forEach((g, i) => {
    const c = chips.find((x) => x.label === g.chip)
    if (c) {
      c.total += g.total
      c.done += g.done
      c.idx.push(i)
    } else chips.push({ label: g.chip, total: g.total, done: g.done, idx: [i] })
  })
  return chips.map((c) => ({ ...c, state: c.done >= c.total ? 'done' : p.started && c.idx.includes(p.current) ? 'now' : '' }))
}

/** A per-browser preference (a goal, a toggle). */
function useStored<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key)
      if (raw != null) setV(JSON.parse(raw) as T)
    } catch {}
  }, [key])
  const save = (x: T) => {
    setV(x)
    try {
      window.localStorage.setItem(key, JSON.stringify(x))
    } catch {}
  }
  return [v, save] as const
}

export default function LearnHome({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = use(params)
  const outline = useOutline(slug)
  const course = outline.data
  const navigate = useNavigate()
  const { summary, error } = useLearn(slug)
  useActiveTime(slug)
  if (!course) {
    if (!outline.missing && !outline.error) return <div className="cz wide" aria-busy="true" />
    return (
      <div className="cz wide">
        <h1>{outline.missing ? 'Course not found' : 'Couldn’t load this course'}</h1>
        {!outline.missing && <p className="cz-error" role="alert">{outline.error}</p>}
        <button className="btn" onClick={() => navigate('/courses')}>All courses</button>
      </div>
    )
  }
  return <Home course={course} s={summary} error={error} />
}

function Home({ course, s, error }: { course: LearnCourse; s: Summary; error: string | null }) {
  const navigate = useNavigate()
  const slug = course.slug
  const counts = courseCounts(course)
  const refs = topicsOf(course)
  const modules = course.parts.flatMap((p) => p.modules)
  const go: Go = (topic, problem, step) => {
    if (topic) navigate(problem ? `/learn/${slug}/${topic}/${problem}` : `/learn/${slug}/${topic}${step ? `?step=${step}` : ''}`)
  }

  const main = s?.recommendations.find((r) => r.kind !== 'weak' && r.kind !== 'review') ?? s?.recommendations[0]
  const here = (main?.topicId ? refs.find((r) => r.topic.id === main.topicId) : undefined) ?? refs[0]
  const hereModule = here?.module

  const [open, setOpen] = useState<Set<string>>(() => new Set(hereModule ? [hereModule.id] : []))
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (hereModule) setOpen((o) => new Set([...o, hereModule.id]))
  }, [hereModule])
  const flip = (set: Set<string>, id: string) => {
    const n = new Set(set)
    if (n.has(id)) n.delete(id)
    else n.add(id)
    return n
  }
  const reveal = (m: LModule, part: Part) => {
    setOpen((o) => new Set([...o, m.id]))
    setCollapsed((c) => {
      const n = new Set(c)
      n.delete(part.id)
      return n
    })
    requestAnimationFrame(() => document.getElementById(`mod-${m.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  const openModules = modules.filter((m) => m.topics.length)
  const doneModules = modules.filter((m) => moduleDone(m, s)).length
  const mastered = s?.stats.mastered ?? 0
  const learning = refs.filter((r) => s?.topics[r.topic.id]?.status === 'learning' || s?.topics[r.topic.id]?.status === 'review')
  const openTopics = refs.filter((r) => !s?.topics[r.topic.id] || s.topics[r.topic.id].status === 'new').length
  const pct = Math.round((mastered / Math.max(1, counts.topics)) * 100)
  const dailyTopic = s?.daily ? refs.find((r) => r.topic.id === s.daily!.topic)?.topic.title : undefined

  // "Notify me as modules open": remembers which modules were open last time and says what's new.
  const [notify, setNotify] = useStored<{ on: boolean; known: string[] }>(`learn.notify.${slug}`, { on: false, known: [] })
  const fresh = notify.on ? openModules.filter((m) => !notify.known.includes(m.id)) : []

  return (
    <div className="cz wide">
      <nav className="cz-crumbs" aria-label="Breadcrumb">
        <button onClick={() => navigate('/courses')}><ChevronLeft />Courses</button>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{course.title}</span>
        {course.lang !== 'design' && <button className="cz-play-link" onClick={() => navigate(`/learn/${slug}/playground`)}><CodeIcon />{course.lang === 'python' ? 'Python' : 'Java'} playground</button>}
      </nav>

      <header className="cz-head">
        <div>
          <h1>{course.title}</h1>
          <p>{modules.length} modules in {course.parts.length} parts<i>·</i>{counts.topics} topics<i>·</i>about {Math.round((counts.topics * MIN_PER_TOPIC) / 60)} h<i>·</i>{course.level}</p>
        </div>
        <section className="cz-progress" aria-label="Your progress">
          <Ring value={mastered / Math.max(1, counts.topics)} size={60} stroke={6}><b>{s ? `${pct}%` : '–'}</b></Ring>
          <div>
            <b>{mastered} of {counts.topics} topics</b>
            <span>{learning.length ? `${plural(learning.length, 'topic')} in progress · ${learning.map((r) => r.topic.title).join(', ')}` : mastered ? 'Nothing in progress right now' : 'Nothing started yet'}</span>
            <ul className="cz-legend">
              <li className="done">Mastered {mastered}</li>
              <li className="now">In progress {learning.length}</li>
              <li className="open">Open {openTopics}</li>
            </ul>
          </div>
        </section>
      </header>
      {error && <p className="cz-error" role="alert">Couldn’t load your progress: {error}</p>}
      {fresh.length > 0 && (
        <p className="cz-news" role="status">
          <BellIcon /><span><b>Now open:</b> {fresh.map((m) => `${pad(modules.indexOf(m) + 1)} ${m.title}`).join(', ')}</span>
          <button onClick={() => setNotify({ ...notify, known: openModules.map((m) => m.id) })}>Got it</button>
        </p>
      )}

      <div className="cz-top">
        <div className="cz-main">
          <Hero s={s} main={main} here={here} go={go} lang={course.lang} />

          <section className="cz-path" aria-labelledby="path-h">
            <div className="cz-path-head">
              <div>
                <h2 id="path-h">Course path</h2>
                <p>
                  {modules.length} modules in order.
                  {openModules.length < modules.length ? ` ${openModules.map((m) => m.title).join(', ')} ${openModules.length === 1 ? 'is' : 'are'} open now; the rest are being written.` : ''}
                </p>
              </div>
              <label className="cz-switch">
                Notify me as modules open
                <input type="checkbox" role="switch" checked={notify.on} onChange={(e) => setNotify({ on: e.target.checked, known: openModules.map((m) => m.id) })} />
                <i aria-hidden="true" />
              </label>
            </div>
            <PathMap course={course} s={s} hereModule={hereModule} onPick={reveal} />
          </section>
        </div>

        <aside className="cz-side">
          <Today slug={slug} s={s} here={here?.topic} go={go} />
          <Daily s={s} topicTitle={dailyTopic} go={go} />
          <Spots s={s} />
        </aside>
      </div>

      <ol className="cz-timeline" aria-label="Parts">
        {course.parts.map((part, pi) => {
          const first = modules.indexOf(part.modules[0]) + 1
          const isHere = Boolean(hereModule && part.modules.includes(hereModule))
          const opened = part.modules.filter((m) => m.topics.length).length
          const isCollapsed = collapsed.has(part.id)
          return (
            <li key={part.id} id={`part-${part.id}`} className={`cz-part ${isHere ? 'here' : ''}`}>
              <span className="cz-node" aria-hidden="true">{pi + 1}</span>
              <div className="cz-part-card">
                <header className="cz-part-head">
                  <div>
                    <small>Part {pi + 1} of {course.parts.length}{isHere ? ' · You are here' : ''}</small>
                    <h3>{part.title}</h3>
                    <p>Modules {pad(first)}–{pad(first + part.modules.length - 1)} · {part.summary ?? PART_SUMMARY[part.id] ?? ''}</p>
                  </div>
                  <div className="cz-part-side">
                    <span><b>{opened} of {part.modules.length} open</b> · {isHere && hereModule ? `you’re on ${pad(modules.indexOf(hereModule) + 1)}` : 'being written'}</span>
                    <span className="cz-segs" aria-hidden="true">
                      {part.modules.map((m) => <i key={m.id} className={moduleDone(m, s) ? 'done' : m === hereModule ? 'here' : m.topics.length ? 'open' : ''} />)}
                    </span>
                    <button onClick={() => setCollapsed((c) => flip(c, part.id))} aria-expanded={!isCollapsed}>
                      {isCollapsed ? 'Expand' : 'Collapse'}<ChevronRight className={isCollapsed ? 'down' : 'up'} />
                    </button>
                  </div>
                </header>
                {!isCollapsed && (
                  <ol className="cz-mods">
                    {part.modules.map((m) => (
                      <Module
                        key={m.id}
                        m={m}
                        no={modules.indexOf(m) + 1}
                        s={s}
                        isOpen={open.has(m.id)}
                        here={m === hereModule}
                        next={Boolean(hereModule) && modules.indexOf(m) === modules.indexOf(hereModule!) + 1 && !m.topics.length}
                        hereTopic={here?.topic.id}
                        onFlip={() => setOpen((o) => flip(o, m.id))}
                        go={go}
                        lang={course.lang}
                      />
                    ))}
                  </ol>
                )}
              </div>
              <div className="cz-check">
                <span className="cz-node diamond" aria-hidden="true" />
                {pi < course.parts.length - 1 ? (
                  <div className="cz-check-card">
                    <span><DiamondIcon /><b>Checkpoint {pi + 1}</b> · {part.title} review · 15 questions</span>
                    <button onClick={() => document.getElementById(`part-${course.parts[pi + 1].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                      Then <b>Part {pi + 2}</b><ArrowRightIcon />
                    </button>
                  </div>
                ) : (
                  <div className="cz-check-card">
                    <span><DiamondIcon /><b>Final checkpoint</b> · timed mock round across all {course.parts.length} parts</span>
                    <em>Unlocks your certificate</em>
                  </div>
                )}
              </div>
            </li>
          )
        })}
        <li className="cz-finish">
          <span className="cz-node goal" aria-hidden="true"><TargetIcon /></span>
          <div className="cz-finish-card">
            <span className="cz-flag" aria-hidden="true"><FlagIcon /></span>
            <div>
              <h3>Finish line: interview-ready</h3>
              <p>Complete all {course.parts.length} parts and checkpoints and you’ll have practised every pattern that shows up in coding interviews.</p>
            </div>
            <b>{doneModules} of {modules.length} modules</b>
          </div>
        </li>
      </ol>
    </div>
  )
}

// ---------- hero ----------

function Hero({ s, main, here, go, lang }: { s: Summary; main: LearnSummary['recommendations'][number] | undefined; here: TopicRef | undefined; go: Go; lang?: CourseLang }) {
  const t = main?.topicId ? here?.topic : undefined
  const preview = useMemo(() => (t ? previewOf(t) : null), [t])
  if (!s) return <section className="cz-hero skel" aria-busy="true"><div className="cz-hero-main"><h2>…</h2></div></section>
  if (!t || !here) {
    return (
      <section className="cz-hero solo" aria-labelledby="cont-h">
        <div className="cz-hero-main">
          <small className="cz-eyebrow">{main?.kind === 'done' ? 'All caught up' : 'Up next'}</small>
          <h2 id="cont-h">{main?.title ?? 'Nothing to do right now'}</h2>
          <p>{main?.reason}</p>
        </div>
      </section>
    )
  }
  const p = progressOf(t, s, lang)
  const items = itemsOf(here.module)
  const pos = items.findIndex((x) => x.id === t.id) + 1
  const label = main?.kind === 'continue' ? 'Continue' : main?.kind === 'prerequisite' ? 'Before the next topic' : 'Up next'
  return (
    <section className={`cz-hero ${preview ? '' : 'solo'}`} aria-labelledby="cont-h">
      <div className="cz-hero-main">
        <small className="cz-eyebrow">{label} · {here.module.title} · Topic {pos} of {items.length}</small>
        <h2 id="cont-h">{t.title}</h2>
        <p>{t.summary}</p>
        <ol className="cz-steps" aria-label="Your progress through this topic">
          {p.groups.map((g, i) => (
            <li key={g.label} className={`${g.done >= g.total ? 'done' : ''} ${i === p.current && p.started ? 'now' : ''}`}>
              <i><em style={{ width: `${(g.done / g.total) * 100}%` }} /></i>
              <span>{g.label}{g.done >= g.total && <CheckIcon />}</span>
            </li>
          ))}
        </ol>
        <div className="cz-hero-act">
          <button className="cz-continue" onClick={() => go(t.id, undefined, p.started ? p.nextStep : undefined)}>
            {p.started ? 'Continue' : 'Start'}<ArrowRightIcon />
          </button>
          <span><ClockIcon />{p.started ? `${p.left} min left` : `${t.minutes} min`}</span>
        </div>
      </div>
      {preview && (
        <div className="cz-peek">
          <div className="cz-cells" aria-hidden="true">
            {preview.state.values.map((v, i) => {
              const ptr = preview.state.pointers?.filter((x) => x.index === i).map((x) => x.name) ?? []
              const out = preview.state.range ? i < preview.state.range[0] || i > preview.state.range[1] : false
              return (
                <span key={i} className={`${out ? 'out' : ''} ${ptr.includes('mid') ? 'mid' : ptr.length ? 'ptr' : ''}`}>
                  <b>{v}</b>
                  <small>{ptr.join(' ')}</small>
                </span>
              )
            })}
          </div>
          <p>Paused at step {preview.at} of {preview.total}{preview.target != null ? ` · looking for ${preview.target}` : ''}</p>
          <button onClick={() => go(t.id, undefined, 'visual')}>Pick up here<ArrowRightIcon /></button>
        </div>
      )}
    </section>
  )
}

/** A still from the topic's first animation, part-way through, to show what "Watch it run" is. */
function previewOf(t: Topic) {
  const block = t.preview as { viz: string; input?: { array?: number[]; target?: number } } | undefined
  const tracer = block ? TRACERS[block.viz] : undefined
  if (!block || !tracer) return null
  const input = { ...tracer.defaults, ...block.input }
  try {
    const steps = tracer.trace(input)
    const arrays = steps.map((x, i) => ({ x, i })).filter((a) => a.x.state.kind === 'array')
    if (!arrays.length) return null
    const pick = arrays.find((a) => (a.x.state as ArrayState).pointers?.some((p) => p.name === 'mid') && a.i >= steps.length / 2) ?? arrays[Math.floor(arrays.length / 2)]
    return { state: pick.x.state as ArrayState, at: pick.i + 1, total: steps.length, target: input.target }
  } catch {
    return null
  }
}

// ---------- the module map ----------

function PathMap({ course, s, hereModule, onPick }: { course: LearnCourse; s: Summary; hereModule?: LModule; onPick: (m: LModule, p: Part) => void }) {
  const modules = course.parts.flatMap((p) => p.modules)
  return (
    <div className="cz-map">
      <div className="cz-map-parts">
        {course.parts.map((part, pi) => {
          const opened = part.modules.filter((m) => m.topics.length).length
          return (
            <div key={part.id} className="cz-map-part" style={{ flexGrow: part.modules.length }}>
              <div className="cz-map-label"><span title={part.title}><b>{pi + 1}</b> {part.short ?? PART_SHORT[part.id] ?? part.title}</span>{opened > 0 && <em>{opened} open</em>}</div>
              <div className="cz-squares">
                {part.modules.map((m) => {
                  const no = modules.indexOf(m) + 1
                  const state = moduleDone(m, s) ? 'done' : m === hereModule ? 'here' : m.topics.length ? 'open' : 'soon'
                  return (
                    <button key={m.id} className={state} onClick={() => onPick(m, part)} title={`${pad(no)} ${m.title}`} aria-label={`Module ${no}: ${m.title}${state === 'soon' ? ', being written' : state === 'here' ? ', you are here' : ''}`}>
                      {state === 'here' && <span className="cz-here-tag">You are here · {pad(no)} {m.title}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <ul className="cz-map-legend">
        <li className="done">Done</li>
        <li className="here">You are here</li>
        <li className="open">Open</li>
        {modules.some((m) => !m.topics.length) && <li className="soon">Being written</li>}
      </ul>
    </div>
  )
}

// ---------- a module in the timeline ----------

function Module({ m, no, s, isOpen, here, next, hereTopic, onFlip, go, lang }: {
  m: LModule; no: number; s: Summary; isOpen: boolean; here: boolean; next: boolean; hereTopic?: string; onFlip: () => void; go: Go; lang?: CourseLang
}) {
  const items = itemsOf(m)
  const written = m.topics.length > 0
  const mastered = items.filter((x) => s?.topics[x.id]?.mastered).length
  const minutes = items.reduce((n, x) => n + (x.topic?.minutes ?? MIN_PER_TOPIC), 0)
  return (
    <li id={`mod-${m.id}`} className={`cz-mod ${written ? 'written' : 'soon'} ${isOpen ? 'open' : ''} ${here ? 'here' : ''}`}>
      <button className="cz-mod-head" onClick={onFlip} aria-expanded={isOpen}>
        <span className="cz-mod-no">{pad(no)}</span>
        <span className="cz-mod-text"><b>{m.title}</b> <small>{m.goal}</small></span>
        {written ? (
          <span className="cz-mod-pill">{mastered} of {plural(items.length, 'topic')} · {duration(minutes)}</span>
        ) : next ? (
          <span className="cz-mod-state next"><BellIcon />Opens next</span>
        ) : (
          <span className="cz-mod-state"><ClockIcon />Soon</span>
        )}
        <span className="cz-chev"><ChevronRight /></span>
      </button>
      {isOpen && (
        <ol className="cz-topics">
          {items.map((x, i) => {
            if (!x.topic) {
              return (
                <li key={x.id} className="cz-topic planned" aria-disabled="true">
                  <span className="cz-radio" aria-hidden="true" />
                  <span className="cz-topic-text"><b>{i + 1} · {x.title}</b><small>Being written</small></span>
                  <span className="cz-topic-min" />
                  <span className="cz-topic-go soon"><ClockIcon />Soon</span>
                </li>
              )
            }
            const t = x.topic
            const p = progressOf(t, s, lang)
            const now = x.id === hereTopic && !p.mastered
            const label = p.mastered ? 'Review' : p.started ? 'Continue' : 'Start'
            return (
              <li key={x.id} className={`cz-topic ${now ? 'now' : ''} ${p.mastered ? 'done' : ''}`}>
                <span className="cz-radio" aria-hidden="true">{p.mastered && <CheckIcon />}</span>
                <span className="cz-topic-text">
                  <b>{i + 1} · {t.title}</b>
                  <span className="cz-chips">
                    {chipsOf(p).map((c) => <span key={c.label} className={c.state}>{c.label}{c.state === 'done' ? <CheckIcon /> : c.state === 'now' ? <i /> : null}</span>)}
                    <small>· {plural(t.problems.length, 'problem')}</small>
                  </span>
                </span>
                <span className="cz-topic-min">{p.started && !p.mastered ? `${p.left} min left` : `${t.minutes} min`}</span>
                <button className={`cz-topic-go ${now ? 'primary' : ''}`} onClick={() => go(t.id, undefined, p.started && !p.mastered ? p.nextStep : undefined)}>{label}<ArrowRightIcon /></button>
              </li>
            )
          })}
          {items.length > 0 && (
            <li className="cz-topic check">
              <span className="cz-radio diamond" aria-hidden="true" />
              <span className="cz-topic-text"><b>Module check · {m.title}</b><small>10 mixed questions. Pass to mark the module done.</small></span>
              <span className="cz-topic-min">10 min</span>
              <span className="cz-topic-go soon">After topic {items.length}</span>
            </li>
          )}
        </ol>
      )}
    </li>
  )
}

// ---------- side cards ----------

function Today({ slug, s, here, go }: { slug: string; s: Summary; here?: Topic; go: Go }) {
  const [goal, setGoal] = useStored<number | null>(`learn.dailyGoal.${slug}`, null)
  const [editing, setEditing] = useState(false)
  if (!s) return <section className="cz-card skel" aria-hidden="true" />
  const target = goal ?? s.stats.goalMin
  const today = Math.round(s.stats.todayMs / 60_000)
  const reached = today >= target
  const day = localDay()
  const now = new Date()
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  const byDay = new Map(s.stats.last7.map((d) => [d.day, d]))
  const week = Array.from({ length: 7 }, (_, i) => localDay(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)))
  const studied = (d: string) => {
    const x = byDay.get(d)
    return Boolean(x && (x.ms >= 60_000 || x.items > 0))
  }
  const streak = s.stats.streak
  const dueReview = s.recommendations.find((r) => r.kind === 'review')
  return (
    <section className="cz-card cz-today" aria-labelledby="today-h">
      <h2 id="today-h">Today <button onClick={() => setEditing((v) => !v)}>{editing ? 'Done' : 'Edit goal'}</button></h2>
      <div className="cz-goal">
        <Ring value={today / target} size={50} stroke={5} />
        <div>
          {editing ? (
            <label className="cz-goal-edit">
              Daily goal{' '}
              <select value={target} onChange={(e) => setGoal(Number(e.target.value))} autoFocus>
                {GOALS.map((g) => <option key={g} value={g}>{g} min</option>)}
              </select>
            </label>
          ) : (
            <b>{today} <small>/ {target} min</small></b>
          )}
          <span>{reached ? 'Daily goal reached. Nice.' : here ? `Finish ${here.title} to hit it` : 'Learn for a few minutes to hit it'}</span>
        </div>
      </div>
      <div className="cz-days">
        {week.map((d, i) => (
          <span key={d} className={`${studied(d) ? 'hit' : ''} ${d === day ? 'now' : ''} ${d > day ? 'future' : ''}`} title={d}>
            {WEEK[i]}
            <i>{studied(d) && <CheckIcon />}</i>
          </span>
        ))}
      </div>
      <p className="cz-streak">
        {streak ? (
          <span><b>{streak}-day streak.</b> {studied(day) ? `Come back tomorrow for ${streak + 1}.` : `Study today to make it ${streak + 1}.`}</span>
        ) : (
          <span><b>No streak yet.</b> Study today to start one.</span>
        )}
      </p>
      {dueReview && (
        <button className="cz-due" onClick={() => go(dueReview.topicId)}>
          <span><b>Review due</b> · {dueReview.title.replace('Review: ', '')}</span><ChevronRight />
        </button>
      )}
    </section>
  )
}

function Daily({ s, topicTitle, go }: { s: Summary; topicTitle?: string; go: Go }) {
  if (!s) return <section className="cz-card skel" aria-hidden="true" />
  const d = s.daily
  return (
    <section className="cz-card cz-daily" aria-labelledby="daily-h">
      <h2 id="daily-h">Daily problem</h2>
      {d ? (
        <button className="cz-daily-row" onClick={() => go(d.topic, d.id)}>
          <span className="cz-daily-ico"><TargetIcon /></span>
          <span>
            <b>{d.title}</b>
            <small><em className={`cz-diff ${d.difficulty}`}>{d.difficulty[0].toUpperCase() + d.difficulty.slice(1)}</em>{topicTitle ? ` · uses ${topicTitle.toLowerCase()}` : ''}</small>
          </span>
          <ChevronRight />
        </button>
      ) : (
        <div className="cz-daily-row locked">
          <span className="cz-daily-ico"><TargetIcon /></span>
          <span><b>Locked for now</b><small>A new problem every day</small></span>
        </div>
      )}
      <p>{d ? 'The same one all day, picked from the topics you’ve started, so you practise what you just learned.' : 'Unlocks the moment you start your first topic, so you practise what you just learned.'}</p>
    </section>
  )
}

function Spots({ s }: { s: Summary }) {
  if (!s) return <section className="cz-card skel" aria-hidden="true" />
  const n = s.stats.attempts
  const ready = n >= ANSWERS_FOR_SPOTS
  return (
    <section className="cz-card cz-spots" aria-labelledby="sk-h">
      <h2 id="sk-h">Strong and weak spots</h2>
      {!ready ? (
        <>
          <p>Shows which topics you’ve got and which need another look after your first <b>{ANSWERS_FOR_SPOTS} answers</b>.</p>
          <span className="cz-spots-n"><b>{n} of {ANSWERS_FOR_SPOTS}</b> answers</span>
          <i className="cz-meter"><em style={{ width: `${(n / ANSWERS_FOR_SPOTS) * 100}%` }} /></i>
        </>
      ) : (
        <>
          <p><b>{s.stats.accuracy == null ? '–' : `${Math.round(s.stats.accuracy * 100)}%`}</b> right over {plural(n, 'answer')} · {plural(s.stats.solved, 'problem')} solved</p>
          {!s.skills.weak.length && !s.skills.strong.length && !s.errors.length && <p>Nothing stands out yet. Spots show up after a few answers on the same idea.</p>}
          {s.skills.weak.map((k) => <Skill key={k.concept} k={k} tone="weak" />)}
          {s.skills.strong.map((k) => <Skill key={k.concept} k={k} tone="strong" />)}
          {s.errors.map((e) => (
            <p key={e.kind} className="cz-err"><b>{e.kind.replace('java.lang.', '').replace('java.util.', '')}</b> in {e.count} recent submissions. {ERROR_HELP[e.kind] ?? PY_ERROR_HELP[e.kind] ?? (e.kind === 'wrong-answer' ? 'Test edge cases (empty input, one element, the largest values) before submitting.' : '')}</p>
          ))}
        </>
      )}
      {s.badges.length > 0 && (
        <ul className="cz-badges" aria-label="Badges">
          {s.badges.map((b) => <li key={b.id} title={b.detail}><SparkIcon />{b.title}</li>)}
        </ul>
      )}
    </section>
  )
}

function Skill({ k, tone }: { k: { concept: string; score: number }; tone: 'weak' | 'strong' }) {
  return (
    <div className={`cz-skill ${tone}`}>
      <span>{k.concept.replace(/-/g, ' ')}</span>
      <i><em style={{ width: `${Math.round(k.score * 100)}%` }} /></i>
      <b>{Math.round(k.score * 100)}%</b>
    </div>
  )
}

// ---------- small pieces ----------

function Ring({ value, size, stroke, children }: { value: number; size: number; stroke: number; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const f = Math.max(0, Math.min(1, value))
  return (
    <span className="cz-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} className="track" strokeWidth={stroke} />
        {f > 0 && <circle cx={size / 2} cy={size / 2} r={r} className="fill" strokeWidth={stroke} strokeDasharray={`${Math.max(c * f, 2)} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
      </svg>
      {children}
    </span>
  )
}

const BellIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 16v-5a6 6 0 0112 0v5l1.5 2h-15z" /><path d="M10 20.5a2.2 2.2 0 004 0" /></svg>
)
const DiamondIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l9 9-9 9-9-9z" /></svg>
)
const FlagIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h12l-2 4 2 4H5" /></svg>
)
