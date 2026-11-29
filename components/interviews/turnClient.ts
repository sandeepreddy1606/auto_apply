'use client'

/**
 * Run one streamed interviewer turn (POST /api/interviews/:id/turn): calls
 * onSay for each spoken sentence as it arrives and resolves with the saved
 * session. Errors (before or during the stream) reject with a readable message.
 */
import { signalUnauthorized } from '@/lib/api'
import type { Session, VoiceStats } from '@/lib/interviews'

export type TurnBody = { opening: true } | { text: string; hint: boolean; code?: string; run?: string; voice?: VoiceStats | null }

export async function streamTurn(id: string, body: TurnBody, onSay: (sentence: string) => void): Promise<Session> {
  const res = await fetch(`/api/interviews/${id}/turn`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  signalUnauthorized(`/api/interviews/${id}/turn`, res.status)
  if (!res.ok || !res.body) {
    const detail = await res.json().then((j: { detail?: string }) => j.detail).catch(() => null)
    throw new Error(detail || 'The interviewer couldn’t answer. Please try again.')
  }
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  let session: Session | null = null
  for (;;) {
    const { value, done } = await reader.read()
    if (value) buf += dec.decode(value, { stream: true })
    let i
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim()
      buf = buf.slice(i + 1)
      if (!line) continue
      const ev = JSON.parse(line) as { say?: string; session?: Session; error?: string }
      if (ev.error) throw new Error(ev.error)
      if (ev.say) onSay(ev.say)
      if (ev.session) session = ev.session
    }
    if (done) break
  }
  if (!session) throw new Error('The interviewer couldn’t answer. Please try again.')
  return session
}
