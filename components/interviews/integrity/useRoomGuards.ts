'use client'

/**
 * The rules of the interview room, and what's recorded when they're tested:
 *
 *   focus       leaving the window or tab (an episode, with its length)
 *   clipboard   paste, drop, copy and cut are blocked, except moving your own
 *               code around inside the editor; each attempt is recorded with its
 *               size only, never its content
 *   keyboard    browser shortcuts that leave or inspect the page (print, save,
 *               view source, developer tools, find, select all) are blocked and
 *               recorded by name; ordinary typing is never recorded
 *   typing      text that appears in a box far faster than it can be typed
 *   menu        the right-click menu is off
 *   network     time offline
 *   screens     a second screen connected (Chrome and Edge can tell; elsewhere
 *               it's "not accessible", never a guess)
 *
 * It returns a nudge to show (a short, honest note when something was
 * recorded) and whether more than one screen is connected right now.
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { monitor } from './monitor'

/** Characters added by one input event beyond which it isn't typing. */
const LARGE_INSERT = 40
/** The same shortcut or menu attempt within this window counts once. */
const REPEAT_MS = 2000

type Where = 'editor' | 'answer' | 'page'
const whereOf = (t: EventTarget | null): Where => {
  const el = t instanceof Element ? t : null
  if (el?.closest('.vr-code, .cm-host')) return 'editor'
  if (el?.closest('input, textarea, [contenteditable="true"]')) return 'answer'
  return 'page'
}

const fmtSecs = (ms: number) => (ms < 60_000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`)

export function useRoomGuards(on: boolean) {
  const [nudge, setNudge] = useState('')
  const [screens, setScreens] = useState<'one' | 'many' | 'unknown'>('unknown')
  const nudgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const last = useRef(new Map<string, number>())
  /** What was copied or cut inside the code editor: pasting it back is fine. */
  const ownCode = useRef('')

  const say = useCallback((text: string) => {
    setNudge(text)
    if (nudgeTimer.current) clearTimeout(nudgeTimer.current)
    nudgeTimer.current = setTimeout(() => setNudge(''), 7000)
  }, [])

  // Notes from the other checks (the face checks) show here too.
  useEffect(() => (on ? monitor.onNudge(say) : undefined), [on, say])

  useEffect(() => {
    if (!on) return
    const once = (key: string) => {
      const now = Date.now()
      if (now - (last.current.get(key) ?? 0) < REPEAT_MS) return false
      last.current.set(key, now)
      return true
    }

    // ---- focus: leaving the window or the tab ----
    const away = () => {
      if (monitor.expectingFocusChange) return
      monitor.begin('focus', 'browser.focus_lost', { how: document.hidden ? 'hidden' : 'blur' })
    }
    const back = () => {
      if (document.hidden) return
      const ms = monitor.end('focus')
      if (ms > 1500) say(`You left the interview window for ${fmtSecs(ms)}. That’s noted in your report.`)
    }
    const onVis = () => (document.hidden ? away() : back())

    // ---- clipboard ----
    const onCopy = (e: ClipboardEvent) => {
      const where = whereOf(e.target)
      const t = e.target
      const text = t instanceof HTMLTextAreaElement || t instanceof HTMLInputElement
        ? t.value.slice(t.selectionStart ?? 0, t.selectionEnd ?? 0)
        : window.getSelection()?.toString() ?? ''
      if (where === 'editor') {
        // Moving your own code around is fine.
        ownCode.current = text
        return
      }
      e.preventDefault()
      monitor.emit(e.type === 'cut' ? 'clipboard.cut_blocked' : 'clipboard.copy_blocked', { where, chars: text.length })
      if (once('copy')) say('Copying is turned off during the interview.')
    }
    const onPaste = (e: ClipboardEvent) => {
      const where = whereOf(e.target)
      const text = e.clipboardData?.getData('text/plain') ?? ''
      const files = e.clipboardData?.files.length ?? 0
      if (where === 'editor' && !files && text && text === ownCode.current) return
      e.preventDefault()
      monitor.emit('clipboard.paste_blocked', { where, chars: text.length, files })
      say('Pasting is turned off during the interview. Type your answer instead.')
    }
    const onDrop = (e: DragEvent) => {
      e.preventDefault()
      const text = e.dataTransfer?.getData('text/plain') ?? ''
      monitor.emit('clipboard.drop_blocked', { where: whereOf(e.target), chars: text.length, files: e.dataTransfer?.files.length ?? 0 })
      say('Dropping text or files in is turned off during the interview.')
    }
    const onDragOver = (e: DragEvent) => e.preventDefault()
    // A paste that didn't come through the paste event (some menus and tools).
    const onBeforeInput = (e: InputEvent) => {
      if (e.inputType !== 'insertFromPaste' && e.inputType !== 'insertFromDrop' && e.inputType !== 'insertFromPasteAsQuotation') return
      const where = whereOf(e.target)
      const text = e.data ?? e.dataTransfer?.getData('text/plain') ?? ''
      if (where === 'editor' && text && text === ownCode.current) return
      e.preventDefault()
      if (once('beforeinput')) monitor.emit('clipboard.paste_blocked', { where, chars: text.length, via: 'input' })
    }

    // ---- typing that isn't typing ----
    const lengths = new WeakMap<EventTarget, number>()
    const lengthOf = (t: EventTarget | null) => (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement ? t.value.length : null)
    const onFocusIn = (e: FocusEvent) => {
      const n = lengthOf(e.target)
      if (n != null && e.target) lengths.set(e.target, n)
    }
    const onInput = (e: Event) => {
      const n = lengthOf(e.target)
      if (n == null || !e.target) return
      const before = lengths.get(e.target) ?? n
      lengths.set(e.target, n)
      const type = (e as InputEvent).inputType ?? ''
      if (n - before >= LARGE_INSERT && !type.startsWith('insertFromPaste') && !type.startsWith('insertFromDrop')) {
        monitor.emit('keyboard.large_insert', { where: whereOf(e.target), chars: n - before, input: type.replace(/[^a-zA-Z]/g, '').slice(0, 24).toLowerCase() || 'unknown' })
      }
    }

    // ---- keyboard shortcuts (never the keys typed) ----
    const blockedKind = (e: KeyboardEvent): string | null => {
      const mod = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (k === 'f12') return 'devtools'
      if (mod && e.shiftKey && ['i', 'j', 'c'].includes(k)) return 'devtools'
      if (mod && e.altKey && ['i', 'j'].includes(k)) return 'devtools'
      if (!mod) return null
      if (k === 'u') return 'view_source'
      if (k === 'p') return 'print'
      if (k === 's') return 'save'
      if (k === 'f' || k === 'g') return 'find'
      if (k === 'a' && whereOf(e.target) === 'page') return 'select_all'
      return null
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const kind = blockedKind(e)
      if (!kind) return
      e.preventDefault()
      e.stopPropagation()
      if (once(`key:${kind}`)) monitor.emit('keyboard.shortcut', { kind })
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' && once('key:printscreen')) monitor.emit('keyboard.shortcut', { kind: 'printscreen' })
    }
    const onMenu = (e: MouseEvent) => {
      e.preventDefault()
      if (once('menu')) monitor.emit('browser.context_menu', { where: whereOf(e.target) })
    }

    // ---- network ----
    const offline = () => monitor.begin('offline', 'network.offline')
    const online = () => monitor.end('offline')
    if (!navigator.onLine) offline()

    window.addEventListener('blur', away)
    window.addEventListener('focus', back)
    document.addEventListener('visibilitychange', onVis)
    document.addEventListener('copy', onCopy, true)
    document.addEventListener('cut', onCopy, true)
    document.addEventListener('paste', onPaste, true)
    document.addEventListener('drop', onDrop, true)
    document.addEventListener('dragover', onDragOver, true)
    document.addEventListener('beforeinput', onBeforeInput, true)
    document.addEventListener('focusin', onFocusIn, true)
    document.addEventListener('input', onInput, true)
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('keyup', onKeyUp, true)
    document.addEventListener('contextmenu', onMenu, true)
    window.addEventListener('offline', offline)
    window.addEventListener('online', online)
    return () => {
      window.removeEventListener('blur', away)
      window.removeEventListener('focus', back)
      document.removeEventListener('visibilitychange', onVis)
      document.removeEventListener('copy', onCopy, true)
      document.removeEventListener('cut', onCopy, true)
      document.removeEventListener('paste', onPaste, true)
      document.removeEventListener('drop', onDrop, true)
      document.removeEventListener('dragover', onDragOver, true)
      document.removeEventListener('beforeinput', onBeforeInput, true)
      document.removeEventListener('focusin', onFocusIn, true)
      document.removeEventListener('input', onInput, true)
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('keyup', onKeyUp, true)
      document.removeEventListener('contextmenu', onMenu, true)
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', online)
      monitor.end('focus')
      monitor.end('offline')
    }
  }, [on, say])

  // ---- screens: Chrome and Edge report whether more than one is connected ----
  useEffect(() => {
    if (!on) return
    const scr = window.screen as Screen & EventTarget & { isExtended?: boolean }
    if (typeof scr.isExtended !== 'boolean') return
    let was = scr.isExtended
    setScreens(was ? 'many' : 'one')
    if (was) monitor.emit('display.multiple_screens', { when: 'start' })
    const onChange = () => {
      const now = Boolean(scr.isExtended)
      if (now === was) return
      monitor.emit('display.screens_changed', { extended: now })
      if (now) monitor.emit('display.multiple_screens', { when: 'during' })
      was = now
      setScreens(now ? 'many' : 'one')
    }
    scr.addEventListener('change', onChange)
    return () => scr.removeEventListener('change', onChange)
  }, [on])

  return { nudge, clearNudge: () => setNudge(''), screens, say }
}

/** Whether this browser can tell how many screens are connected (no prompt needed). */
export function screensNow(): 'one' | 'many' | 'unknown' {
  const scr = (typeof window !== 'undefined' ? window.screen : null) as (Screen & { isExtended?: boolean }) | null
  return typeof scr?.isExtended === 'boolean' ? (scr.isExtended ? 'many' : 'one') : 'unknown'
}
