'use client'

/**
 * The live browser: what the automation browser shows right now, and (when
 * the automation has stopped) the controls to use it yourself: click, scroll,
 * type, keys, back and reload. This is how you sign in, solve a CAPTCHA or
 * click through a page when the browser runs on a server or hidden.
 *
 * The picture refreshes about once a second while it's on screen (faster just
 * after you do something) and pauses when the tab is hidden.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { request } from '@/lib/api'
import { authedBlobUrl } from '@/lib/career-api'

type Input =
  | { type: 'click' | 'dblclick'; x: number; y: number }
  | { type: 'scroll'; x: number; y: number; dy: number }
  | { type: 'key'; key: string }
  | { type: 'type'; text: string }
  | { type: 'back' | 'reload' }

const SPECIAL: Record<string, string> = {
  Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete', Escape: 'Escape',
  ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight',
  Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown',
}

export default function LiveBrowser({ sid, canControl, why, hint }: {
  sid: number
  /** The automation has stopped: you may use the page. */
  canControl: boolean
  /** Why you can't, when you can't. */
  why?: string
  /** What to do in it, shown above the picture. */
  hint?: string
}) {
  const [src, setSrc] = useState<string | null>(null)
  const [url, setUrl] = useState('')
  const [state, setState] = useState<'loading' | 'live' | 'closed' | 'offline' | 'error'>('loading')
  const [error, setError] = useState('')
  const [typing, setTyping] = useState('')
  const [focused, setFocused] = useState(false)
  const [sending, setSending] = useState(false)
  const img = useRef<HTMLImageElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const prev = useRef<string | null>(null)
  const kick = useRef<() => void>(() => {})
  const typed = useRef('')
  const typeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Refresh loop.
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let closed = false
    const tick = async () => {
      clearTimeout(timer)
      if (!alive) return
      if (document.visibilityState === 'visible') {
        try {
          const r = await authedBlobUrl(`/api/apply/${sid}/screen`)
          if (!alive) return URL.revokeObjectURL(r.url)
          const live = r.headers.get('X-Live-State')
          if (live === 'closed' || live === 'offline') {
            URL.revokeObjectURL(r.url)
            closed = true
            setState(live)
          } else {
            if (prev.current) URL.revokeObjectURL(prev.current)
            prev.current = r.url
            setSrc(r.url)
            setUrl(decodeURIComponent(r.headers.get('X-Page-Url') || ''))
            setState('live')
            closed = false
          }
        } catch (e) {
          const msg = (e as Error).message
          closed = /finished/.test(msg)
          setState('error')
          setError(msg)
        }
      }
      if (alive) timer = setTimeout(tick, closed ? 5000 : canControl ? 700 : 1500)
    }
    kick.current = () => {
      clearTimeout(timer)
      timer = setTimeout(tick, 250)
    }
    void tick()
    const onVis = () => document.visibilityState === 'visible' && kick.current()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      alive = false
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [sid, canControl])
  useEffect(() => () => {
    if (prev.current) URL.revokeObjectURL(prev.current)
  }, [])

  /**
   * Inputs go out strictly one after another: a click and the typing after it
   * must reach the page in the order you did them.
   */
  const chain = useRef<Promise<void>>(Promise.resolve())
  const send = useCallback(
    (input: Input): Promise<void> => {
      if (!canControl) return Promise.resolve()
      const run = async () => {
        try {
          await request(`/api/apply/${sid}/input`, { method: 'POST', body: JSON.stringify(input) })
          setError('')
        } catch (e) {
          setError((e as Error).message)
        }
        kick.current()
      }
      chain.current = chain.current.then(run, run)
      return chain.current
    },
    [sid, canControl],
  )

  /** Where on the page a pointer event landed, as fractions of the picture. */
  const at = (e: { clientX: number; clientY: number }) => {
    const r = img.current!.getBoundingClientRect()
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }
  }

  // Wheel needs a non-passive listener to keep the app page from scrolling instead.
  useEffect(() => {
    const el = img.current
    if (!el || !canControl) return
    let acc = 0
    let t: ReturnType<typeof setTimeout> | undefined
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      acc += e.deltaY
      const p = at(e)
      clearTimeout(t)
      t = setTimeout(() => {
        const dy = Math.round(acc)
        acc = 0
        if (dy) void send({ type: 'scroll', ...p, dy })
      }, 120)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [canControl, send, src])

  /** Typed characters go out in small batches, not one request per key. */
  const flushTyped = () => {
    clearTimeout(typeTimer.current)
    const text = typed.current
    typed.current = ''
    if (text) void send({ type: 'type', text })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!canControl || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key.length === 1) {
      e.preventDefault()
      typed.current += e.key
      clearTimeout(typeTimer.current)
      typeTimer.current = setTimeout(flushTyped, 150)
      return
    }
    const key = e.key === 'Tab' && e.shiftKey ? 'Shift+Tab' : SPECIAL[e.key]
    if (key) {
      e.preventDefault()
      flushTyped()
      void send({ type: 'key', key })
    }
  }

  const onPaste = (e: React.ClipboardEvent) => {
    if (!canControl) return
    const text = e.clipboardData.getData('text')
    if (text) {
      e.preventDefault()
      flushTyped()
      void send({ type: 'type', text })
    }
  }

  const typeBox = async (enter: boolean) => {
    if (!typing && !enter) return
    setSending(true)
    if (typing) await send({ type: 'type', text: typing })
    if (enter) await send({ type: 'key', key: 'Enter' })
    setTyping('')
    setSending(false)
  }

  let host = ''
  try {
    host = url ? new URL(url).host : ''
  } catch {
    host = ''
  }

  return (
    <section className={`live ${canControl ? 'ctl' : ''} ${focused ? 'focus' : ''}`} aria-label="Live browser">
      <div className="live-bar">
        <span className={`live-dot ${state}`} aria-hidden="true" />
        <span className="live-url" title={url}>{state === 'closed' ? 'Page closed' : state === 'offline' ? 'Waiting for the worker' : host || 'Connecting…'}</span>
        {canControl && state === 'live' && (
          <>
            <button className="link-btn small" onClick={() => void send({ type: 'back' })}>Back</button>
            <button className="link-btn small" onClick={() => void send({ type: 'reload' })}>Reload</button>
          </>
        )}
      </div>
      {hint && state === 'live' && <p className="live-hint">{hint}</p>}
      {!canControl && why && state === 'live' && <p className="live-hint muted">{why}</p>}
      <div
        ref={box}
        className="live-screen"
        tabIndex={canControl ? 0 : -1}
        role={canControl ? 'application' : undefined}
        aria-label={canControl ? 'The application page. Click to use it; type when it has focus.' : 'The application page'}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          flushTyped()
          setFocused(false)
        }}
      >
        {src && (state === 'live' || state === 'error') ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={img}
            src={src}
            alt=""
            draggable={false}
            onClick={(e) => {
              if (!canControl) return
              box.current?.focus()
              void send({ type: 'click', ...at(e) })
            }}
            onDoubleClick={(e) => canControl && void send({ type: 'dblclick', ...at(e) })}
          />
        ) : (
          <div className="live-empty">
            {state === 'loading'
              ? 'Connecting to the browser…'
              : state === 'closed'
                ? 'The browser page isn’t open right now (it closes after a while without use). “Continue filling” opens it again.'
                : state === 'offline'
                  ? 'The live page isn’t available: the background worker is starting or restarting. This checks again by itself.'
                  : error}
          </div>
        )}
      </div>
      {canControl && state === 'live' && (
        <form className="live-type" onSubmit={(e) => { e.preventDefault(); void typeBox(true) }}>
          <input
            value={typing}
            onChange={(e) => setTyping(e.target.value)}
            placeholder="Click a box in the page, then type here (or type straight into the page)"
            aria-label="Text to type into the page"
            autoComplete="off"
            maxLength={2000}
          />
          <button type="button" className="btn sm" disabled={!typing || sending} onClick={() => void typeBox(false)}>Type</button>
          <button type="submit" className="btn sm" disabled={sending}>Type + Enter</button>
        </form>
      )}
      {error && state === 'live' && <p className="live-err">{error}</p>}
    </section>
  )
}
