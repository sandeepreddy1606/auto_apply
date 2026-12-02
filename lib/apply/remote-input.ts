/**
 * The live browser's input events: what the app may send to the automation
 * page, checked on both sides. Pure (shared by the web server, the worker and
 * the tests).
 */
export const REMOTE_KV = 'worker.remote'

/** Keys the live view may press. Text goes through `type`. */
export const KEYS = new Set([
  'Enter', 'Tab', 'Shift+Tab', 'Backspace', 'Delete', 'Escape', 'Space',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown',
])

export type RemoteInput =
  | { type: 'click' | 'dblclick'; x: number; y: number }
  | { type: 'scroll'; x: number; y: number; dy: number }
  | { type: 'key'; key: string }
  | { type: 'type'; text: string }
  | { type: 'back' | 'reload' }

const frac = (v: unknown): number | null => {
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 && n <= 1 ? n : null
}

/** Check an input event from the app; returns it cleaned, or an error message. */
export function parseInput(b: Record<string, unknown>): RemoteInput | string {
  switch (b.type) {
    case 'click':
    case 'dblclick': {
      const x = frac(b.x)
      const y = frac(b.y)
      return x === null || y === null ? 'x and y must be between 0 and 1.' : { type: b.type, x, y }
    }
    case 'scroll': {
      const x = frac(b.x) ?? 0.5
      const y = frac(b.y) ?? 0.5
      const dy = Math.max(-3000, Math.min(3000, Math.round(Number(b.dy) || 0)))
      return dy ? { type: 'scroll', x, y, dy } : 'dy must be a non-zero number.'
    }
    case 'key':
      return typeof b.key === 'string' && KEYS.has(b.key) ? { type: 'key', key: b.key } : 'That key isn’t supported.'
    case 'type': {
      const text = typeof b.text === 'string' ? b.text.slice(0, 2000) : ''
      return text ? { type: 'type', text } : 'Nothing to type.'
    }
    case 'back':
    case 'reload':
      return { type: b.type }
    default:
      return 'Unknown input.'
  }
}
