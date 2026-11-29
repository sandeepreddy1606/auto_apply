/**
 * Reading an interviewer turn while it is still being written, so speech can
 * start on the first sentence instead of after the whole reply.
 *
 * The interviewer writes tagged text, "say" first:
 *   <say>Spoken words.</say>
 *   <stage>approach</stage>                                 (optional, a STAGES id)
 *   <show>Text or code for the candidate's screen</show>   (optional)
 *   <editor>open|closed|unchanged</editor>                  (optional)
 *   <done>true|false</done>                                 (optional)
 *
 * feed() returns the sentences of <say> that are complete so far; finish()
 * returns the whole turn. Untagged output is treated as all spoken. Pure.
 */
import type { EditorCue, Turn } from './index'

const OPEN = '<say>'
const CLOSE = '</say>'

export class TurnReader {
  private raw = ''
  /** How much of the spoken part has already been handed out as sentences. */
  private emitted = 0

  /** Add streamed text; returns newly completed spoken sentences. */
  feed(chunk: string): string[] {
    this.raw += chunk
    const { text, closed } = this.spoken()
    const pending = text.slice(this.emitted)
    const out: string[] = []
    // A sentence ends at . ! ? (or a line break) followed by whitespace.
    const re = /[^.!?\n]*(?:[.!?]+["')\]]*(?=\s)|\n)/g
    let m: RegExpExecArray | null
    let used = 0
    while ((m = re.exec(pending)) && m[0].length) {
      const s = m[0].trim()
      if (s) out.push(s)
      used = re.lastIndex
    }
    // A long clause without punctuation yet: speak up to the last comma so the voice keeps up.
    if (!closed && pending.length - used > 220) {
      const rest = pending.slice(used)
      const comma = rest.lastIndexOf(', ', 200)
      if (comma > 40) {
        out.push(rest.slice(0, comma + 1).trim())
        used += comma + 1
      }
    }
    if (closed) {
      const tail = pending.slice(used).trim()
      if (tail) out.push(tail)
      used = pending.length
    }
    this.emitted += used
    return out
  }

  /** The spoken part so far, and whether it has ended. */
  private spoken(): { text: string; closed: boolean } {
    const start = this.raw.indexOf(OPEN)
    if (start < 0) {
      // No tags (yet). Text before any other tag counts as spoken once we know there is no <say>.
      const anyTag = this.raw.search(/<(show|editor|done|stage)>/)
      if (anyTag >= 0) return { text: this.raw.slice(0, anyTag), closed: true }
      return { text: this.raw.length > 12 || !'<say>'.startsWith(this.raw.trimStart()) ? this.raw : '', closed: false }
    }
    const body = this.raw.slice(start + OPEN.length)
    const end = body.indexOf(CLOSE)
    if (end >= 0) return { text: body.slice(0, end), closed: true }
    // Hold back a partial "</sa" at the end.
    const partial = body.lastIndexOf('<')
    return { text: partial >= 0 && CLOSE.startsWith(body.slice(partial)) ? body.slice(0, partial) : body, closed: false }
  }

  /** The finished turn. Throws when nothing was said. */
  finish(): Turn {
    const tag = (name: string) => {
      const m = new RegExp(`<${name}>([\\s\\S]*?)(?:</${name}>|$)`).exec(this.raw)
      return m ? m[1].trim() : null
    }
    let message = tag('say')
    if (message === null) message = this.raw.replace(/<(show|editor|done|stage)>[\s\S]*?(<\/\1>|$)/g, '').trim()
    message = message.replace(/\s+/g, ' ').trim()
    if (!message) throw new Error('The interviewer’s reply was empty.')
    const editorRaw = (tag('editor') ?? '').toLowerCase()
    const editor: EditorCue = editorRaw === 'open' || editorRaw === 'closed' ? editorRaw : 'unchanged'
    return {
      message: message.slice(0, 4000),
      show: (tag('show') ?? '').slice(0, 4000),
      editor,
      done: /^true$/i.test(tag('done') ?? ''),
      stage: (tag('stage') ?? '').toLowerCase().slice(0, 40),
    }
  }
}
