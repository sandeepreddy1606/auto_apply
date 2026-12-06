'use client'

/** Small pieces shared by the readiness screen and the call. */

export type CheckState = 'ok' | 'warn' | 'bad' | 'wait'

/** A live microphone level: three bars that follow how loud you are. */
export function MicBars({ level }: { level: number }) {
  const h = (k: number) => `${Math.round(3 + Math.min(1, level * k) * 11)}px`
  return (
    <span className="vr-level moving" aria-hidden="true">
      <i style={{ height: h(0.8) }} /><i style={{ height: h(1.3) }} /><i style={{ height: h(1) }} />
    </span>
  )
}

/** Remembered per browser. */
export const prefs = {
  get(k: string): string {
    try {
      return window.localStorage.getItem(k) ?? ''
    } catch {
      return ''
    }
  },
  set(k: string, v: string): void {
    try {
      if (v) window.localStorage.setItem(k, v)
      else window.localStorage.removeItem(k)
    } catch {
      /* private mode: preferences are a convenience only */
    }
  },
}

/** How long a pause hands the turn back (not while the editor is open). */
export const PAUSES = { short: 1800, normal: 2600, long: 3800 } as const
export type PauseKey = keyof typeof PAUSES
