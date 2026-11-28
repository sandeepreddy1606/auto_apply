/**
 * Learning loop: answers you type or correct during review become reusable.
 *   question → answer        (answer_bank)
 *   field signature → key    (field_mappings, when the value equals a profile field)
 */
import { sql } from '@/lib/server/db'
import { currentUserId } from '@/lib/server/tenant'
import type { AnswerBankEntry, FormField, Profile } from '@/lib/types'

import { fieldSig, normQuestion, PROFILE_RULES } from './resolve'
import type { ResolveContext } from './resolve'

const now = () => new Date().toISOString()

export async function loadBank(): Promise<ResolveContext['bank']> {
  const rows = await sql.all('SELECT question_norm, answer, field_type FROM answer_bank WHERE user_id = ? ORDER BY uses DESC, id DESC LIMIT 2000', [currentUserId()])
  return rows.map((r) => ({ question_norm: String(r.question_norm), answer: String(r.answer), field_type: String(r.field_type) }))
}

/**
 * Which profile field each form field means. Your own mappings win; then what
 * other users' forms taught us (a field signature → a profile key name holds
 * no personal data), so a form someone already filled needs no AI for you.
 */
export async function loadMappings(atsType: string): Promise<ResolveContext['mappings']> {
  const rows = await sql.all(
    'SELECT field_sig, profile_key FROM field_mappings WHERE ats_type = ? ORDER BY CASE WHEN user_id = ? THEN 0 ELSE 1 END, uses DESC LIMIT 5000',
    [atsType, currentUserId()],
  )
  const seen = new Set<string>()
  const out: ResolveContext['mappings'] = []
  for (const r of rows) {
    const sig = String(r.field_sig)
    if (seen.has(sig)) continue
    seen.add(sig)
    out.push({ field_sig: sig, profile_key: String(r.profile_key) })
  }
  return out
}

export async function rememberAnswer(field: FormField, answer: string, atsType: string): Promise<void> {
  const q = normQuestion(field.label)
  if (!q || !answer.trim() || field.kind === 'file') return
  const uid = currentUserId()
  const existing = await sql.one('SELECT id FROM answer_bank WHERE question_norm = ? AND user_id = ?', [q, uid])
  if (existing) {
    await sql.run('UPDATE answer_bank SET answer = ?, field_type = ?, uses = uses + 1, last_used_at = ? WHERE id = ? AND user_id = ?', [
      answer,
      field.kind,
      now(),
      Number(existing.id),
      uid,
    ])
  } else {
    await sql.insert(
      'INSERT INTO answer_bank (question_norm, question_raw, answer, field_type, ats_type, uses, last_used_at, created_at, user_id) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)',
      [q, field.label.slice(0, 400), answer, field.kind, atsType, now(), now(), uid],
    )
  }
}

/** If the value you typed equals one of your profile fields, remember that mapping for this ATS. */
export async function rememberMapping(field: FormField, answer: string, atsType: string, profile: Partial<Profile>): Promise<void> {
  const v = answer.trim().toLowerCase()
  if (!v) return
  const ctx = { profile } as ResolveContext
  for (const [, key, get] of PROFILE_RULES) {
    if (!get) continue
    if ((get(ctx) || '').trim().toLowerCase() === v) {
      const sig = fieldSig(field)
      const uid = currentUserId()
      const ex = await sql.one('SELECT id FROM field_mappings WHERE ats_type = ? AND field_sig = ? AND user_id = ?', [atsType, sig, uid])
      if (ex) await sql.run('UPDATE field_mappings SET profile_key = ?, uses = uses + 1, last_used_at = ? WHERE id = ? AND user_id = ?', [key, now(), Number(ex.id), uid])
      else
        await sql.insert('INSERT INTO field_mappings (ats_type, field_sig, label_norm, profile_key, uses, last_used_at, user_id) VALUES (?, ?, ?, ?, 1, ?, ?)', [
          atsType,
          sig,
          normQuestion(field.label),
          key,
          now(),
          uid,
        ])
      return
    }
  }
}

export async function bumpUses(questionNorms: string[]): Promise<void> {
  for (const q of questionNorms) {
    await sql.run('UPDATE answer_bank SET uses = uses + 1, last_used_at = ? WHERE question_norm = ? AND user_id = ?', [now(), q, currentUserId()])
  }
}

// ---------- CRUD for Settings → Application answers → Learned answers ----------

function toEntry(r: Record<string, unknown>): AnswerBankEntry {
  return {
    id: Number(r.id),
    question_raw: String(r.question_raw),
    question_norm: String(r.question_norm),
    answer: String(r.answer),
    field_type: String(r.field_type),
    ats_type: (r.ats_type as string) ?? null,
    uses: Number(r.uses ?? 0),
    last_used_at: (r.last_used_at as string) ?? null,
    created_at: String(r.created_at),
  }
}

export async function listBank(q?: string | null): Promise<AnswerBankEntry[]> {
  const uid = currentUserId()
  const rows = q
    ? await sql.all(`SELECT * FROM answer_bank WHERE user_id = ? AND (question_raw ${sql.LIKE} ? OR answer ${sql.LIKE} ?) ORDER BY uses DESC, id DESC LIMIT 500`, [uid, `%${q}%`, `%${q}%`])
    : await sql.all('SELECT * FROM answer_bank WHERE user_id = ? ORDER BY uses DESC, id DESC LIMIT 500', [uid])
  return rows.map(toEntry)
}

export async function addBankEntry(question: string, answer: string): Promise<AnswerBankEntry> {
  const uid = currentUserId()
  const id = await sql.insert(
    'INSERT INTO answer_bank (question_norm, question_raw, answer, field_type, ats_type, uses, created_at, user_id) VALUES (?, ?, ?, ?, NULL, 0, ?, ?)',
    [normQuestion(question), question.slice(0, 400), answer, 'text', now(), uid],
  )
  return toEntry((await sql.one('SELECT * FROM answer_bank WHERE id = ? AND user_id = ?', [id, uid]))!)
}

export async function updateBankEntry(id: number, fields: { question?: string; answer?: string }): Promise<void> {
  if (fields.question != null) {
    await sql.run('UPDATE answer_bank SET question_raw = ?, question_norm = ? WHERE id = ? AND user_id = ?', [fields.question, normQuestion(fields.question), id, currentUserId()])
  }
  if (fields.answer != null) await sql.run('UPDATE answer_bank SET answer = ? WHERE id = ? AND user_id = ?', [fields.answer, id, currentUserId()])
}

export async function deleteBankEntry(id: number): Promise<void> {
  await sql.run('DELETE FROM answer_bank WHERE id = ? AND user_id = ?', [id, currentUserId()])
}

export async function bankStats(): Promise<{ answers: number; mappings: number }> {
  const uid = currentUserId()
  const a = Number((await sql.one('SELECT COUNT(*) AS n FROM answer_bank WHERE user_id = ?', [uid]))?.n ?? 0)
  const m = Number((await sql.one('SELECT COUNT(*) AS n FROM field_mappings WHERE user_id = ?', [uid]))?.n ?? 0)
  return { answers: a, mappings: m }
}
