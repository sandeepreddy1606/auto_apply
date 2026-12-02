'use client'

/**
 * The debrief: verdict, rubric scores, strengths and fixes, answer by answer,
 * how you sounded, what a strong answer covers, lessons to practise, a
 * comparison with your last round of the same kind, and what to do next
 * (retake on the weakest area, same round again, download the transcript).
 */
import { useEffect, useState } from 'react'

import { fmtClock, MessageText, VERDICT_TONE } from '@/components/interviews/parts'
import { ArrowRightIcon } from '@/components/Icons'
import { useNavigate } from '@/components/Navigation'
import { useToast } from '@/components/Toast'
import { request } from '@/lib/api'
import { findCourse, findLesson } from '@/lib/courses'
import { againInput, KINDS, transcriptMarkdown, VERDICTS, voiceSummary } from '@/lib/interviews'
import type { Feedback, Session, SessionSummary } from '@/lib/interviews'

export default function Report({ s, feedback: f, elapsed }: { s: Session; feedback: Feedback; elapsed: number }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [starting, setStarting] = useState<string | null>(null)
  const [prev, setPrev] = useState<number | null>(null)
  const avg = f.scores.reduce((n, x) => n + x.score, 0) / Math.max(1, f.scores.length)
  const weakest = [...f.scores].sort((a, b) => a.score - b.score)[0]
  const answers = s.messages.filter((m) => m.role === 'candidate' && !m.hint).length

  // Compare with the previous debriefed round of the same kind.
  useEffect(() => {
    request<{ items: SessionSummary[] }>(`/api/interviews?kind=${s.kind}&status=completed&sort=newest&size=50`)
      .then(({ items }) => {
        const mine = s.createdAt ?? s.startedAt
        const earlier = items.filter((x) => x.id !== s.id && x.score != null && x.createdAt < mine)[0]
        setPrev(earlier?.score ?? null)
      })
      .catch(() => {})
  }, [s.id, s.kind, s.startedAt])

  const again = async (focus: string, key: string) => {
    setStarting(key)
    try {
      const next = await request<Session>('/api/interviews', { method: 'POST', body: JSON.stringify(againInput(s, focus)) })
      navigate(`/interviews/${next.id}`)
    } catch (e) {
      toast((e as Error).message, 'error')
      setStarting(null)
    }
  }

  const download = () => {
    const blob = new Blob([transcriptMarkdown(s)], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `interview-${s.kind}-${s.startedAt.slice(0, 10)}.md`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const voice = voiceSummary(s)
  const lessons = f.practise.map((ref) => {
    const [slug, id] = ref.split('/')
    const c = findCourse(slug)
    const r = c ? findLesson(c, id) : undefined
    return c && r ? { ref, slug, id, title: r.lesson.title, course: c.short, module: r.module.title } : null
  }).filter(Boolean) as { ref: string; slug: string; id: string; title: string; course: string; module: string }[]

  return (
    <section className="report" aria-labelledby="report-h">
      <div className="rp-hero">
        <div className="rp-verdict">
          <h2 id="report-h" className={`rp-title ${VERDICT_TONE[f.verdict]}`}>{VERDICTS[f.verdict]}</h2>
          <p className="rp-summary">{f.summary}</p>
          <p className="rp-meta">
            {Math.round(elapsed / 60000)} min · {answers} {answers === 1 ? 'answer' : 'answers'} · average {avg.toFixed(1)} of 4
            {s.integrity?.fullscreenExits ? ` · left full screen ${s.integrity.fullscreenExits} ${s.integrity.fullscreenExits === 1 ? 'time' : 'times'}` : ''}
            {prev != null && (
              <span className={`rp-delta ${avg - prev > 0.05 ? 'up' : avg - prev < -0.05 ? 'down' : ''}`}>
                {avg - prev > 0.05 ? `▲ ${(avg - prev).toFixed(1)}` : avg - prev < -0.05 ? `▼ ${(prev - avg).toFixed(1)}` : 'Same'} vs your last {KINDS[s.kind].label.toLowerCase()} round
              </span>
            )}
          </p>
        </div>
        <ul className="rp-scores">
          {f.scores.map((x) => (
            <li key={x.area}>
              <div className="rs-top">
                <b>{x.area}</b>
                <span className="rs-steps" aria-label={`${x.score} of 4`}>
                  {[1, 2, 3, 4].map((n) => <i key={n} className={n <= x.score ? `on s${x.score}` : ''} />)}
                </span>
              </div>
              {x.note && <p>{x.note}</p>}
            </li>
          ))}
        </ul>
      </div>

      <div className="rp-cols">
        <div className="rp-block keep">
          <h3>Keep doing</h3>
          <ul>{f.strengths.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="rp-block fix">
          <h3>Work on</h3>
          <ul>{f.improvements.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>

      {!!f.moments?.length && (
        <div className="rp-block moments">
          <h3>Answer by answer</h3>
          <ol className="rpm-list">
            {f.moments.map((m, i) => (
              <li key={i} className={`rpm ${m.rating}`}>
                <div className="rpm-top">
                  <span className="rpm-q">{m.question}</span>
                  <span className={`rpm-tag ${m.rating}`}>{m.rating === 'strong' ? 'Strong' : m.rating === 'ok' ? 'Okay' : 'Weak'}</span>
                </div>
                <p>{m.note}</p>
                {m.better && (
                  <details>
                    <summary>A stronger answer</summary>
                    <p className="rpm-better">{m.better}</p>
                  </details>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {voice && (
        <div className="rp-block voice">
          <h3>How you sounded</h3>
          <dl className="rp-voice">
            <div>
              <dt>Pace</dt>
              <dd>{voice.wpm}<small> words a minute</small></dd>
              <p>{voice.wpm < 110 ? 'On the slow side. Fine while you think, but keep explanations moving.' : voice.wpm > 170 ? 'Fast. Slow down when you explain the key idea so it lands.' : 'A clear, comfortable pace.'}</p>
            </div>
            <div>
              <dt>Filler words</dt>
              <dd>{voice.fillers}<small> ({voice.fillersPerMin} a minute)</small></dd>
              <p>{voice.fillersPerMin > 6 ? 'Noticeable. A short silent pause sounds more confident than “um” or “like”.' : voice.fillersPerMin > 2 ? 'A few. Pausing instead of filling would tighten it.' : 'Very few. Your answers sound composed.'}</p>
            </div>
            {voice.waitSec != null && (
              <div>
                <dt>Before answering</dt>
                <dd>{voice.waitSec}<small> s on average</small></dd>
                <p>{voice.waitSec > 8 ? 'Long silences. Say what you’re thinking (“Let me think about the edge cases…”) so they can follow you.' : voice.waitSec < 1 ? 'Very quick. It’s fine to take a beat to structure your answer.' : 'A natural pause to collect your thoughts.'}</p>
              </div>
            )}
            <div>
              <dt>Longest answer</dt>
              <dd>{fmtClock(voice.longestSec * 1000)}</dd>
              <p>{voice.longestSec > 150 ? 'Long. Give the headline first, then the detail if they ask.' : 'Well sized for a spoken answer.'}</p>
            </div>
          </dl>
        </div>
      )}

      {f.ideal && (
        <div className="rp-block ideal">
          <h3>What a strong answer covers</h3>
          <MessageText text={f.ideal} />
        </div>
      )}

      {lessons.length > 0 && (
        <div className="rp-practise">
          <h3>Practise next</h3>
          <div className="rpp-list">
            {lessons.map((l) => (
              <button key={l.ref} className="rpp" onClick={() => navigate(`/courses/${l.slug}/${l.id}`)}>
                <small>{l.course} · {l.module}</small>
                <b>{l.title}</b>
                <ArrowRightIcon />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rp-again">
        {weakest && weakest.score < 4 && (
          <button className="btn primary" onClick={() => void again(`${weakest.area}${weakest.note ? ` (${weakest.note})` : ''}`, 'focus')} disabled={!!starting}>
            {starting === 'focus' ? 'Setting up…' : <>Retake, focusing on {weakest.area.toLowerCase()}<ArrowRightIcon /></>}
          </button>
        )}
        <button className="btn" onClick={() => void again('', 'same')} disabled={!!starting}>{starting === 'same' ? 'Setting up…' : 'Same round again'}</button>
        <button className="btn" onClick={() => navigate('/interviews')}>Another round</button>
        <button className="btn" onClick={download}>Download transcript</button>
      </div>
    </section>
  )
}
