'use client'

/**
 * A code editor for Java or Python (CodeMirror 6, loaded in the browser only): highlighting,
 * auto-indent, bracket matching, Ctrl/Cmd + Enter to run, and compile-error
 * lines marked. Read-only mode shows code with an optional highlighted line
 * (the line an animation is on).
 */
import { useEffect, useRef } from 'react'

import type { EditorView } from '@codemirror/view'

export interface JavaEditorProps {
  value: string
  onChange?: (v: string) => void
  onRun?: () => void
  errorLines?: number[]
  /** Highlight this line (1-based), e.g. the line a visualisation is on. */
  activeLine?: number | null
  readOnly?: boolean
  /** Accessible name. */
  label: string
  minHeight?: number
  /** Highlighting and indentation for this language (default Java). */
  lang?: 'java' | 'python'
}

export default function JavaEditor({ value, onChange, onRun, errorLines = [], activeLine = null, readOnly = false, label, minHeight, lang: language = 'java' }: JavaEditorProps) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const cb = useRef({ onChange, onRun })
  // The editor loads asynchronously; it starts from the latest value, not the first render's.
  const latest = useRef(value)
  useEffect(() => {
    cb.current = { onChange, onRun }
    latest.current = value
  })
  const fx = useRef<{ errors?: (l: number[]) => void; active?: (l: number | null) => void }>({})

  useEffect(() => {
    let destroyed = false
    void (async () => {
      const [{ basicSetup }, viewMod, stateMod, lang, mode, hl, commands] = await Promise.all([
        import('codemirror'),
        import('@codemirror/view'),
        import('@codemirror/state'),
        import('@codemirror/language'),
        language === 'python'
          ? import('@codemirror/legacy-modes/mode/python').then((m) => m.python)
          : import('@codemirror/legacy-modes/mode/clike').then((m) => m.java),
        import('@lezer/highlight'),
        import('@codemirror/commands'),
      ])
      if (destroyed || !host.current) return
      const { tags: t } = hl
      const style = lang.HighlightStyle.define([
        { tag: t.comment, color: '#8b949e', fontStyle: 'italic' },
        { tag: t.keyword, color: '#ff8a7a' },
        { tag: [t.string, t.special(t.string)], color: '#a5d6ff' },
        { tag: [t.number, t.bool, t.null, t.atom], color: '#79c0ff' },
        { tag: [t.typeName, t.className], color: '#e3b8ff' },
        { tag: [t.definition(t.variableName), t.function(t.variableName)], color: '#ffd27a' },
        { tag: t.operator, color: '#e6edf3' },
        { tag: t.meta, color: '#ffa657' },
      ])
      const { EditorView: EV, Decoration, keymap } = viewMod
      const { EditorState, StateEffect, StateField } = stateMod
      const lineMarks = (cls: string) => {
        const set = StateEffect.define<number[]>()
        const field = StateField.define({
          create: () => Decoration.none,
          update(deco, tr) {
            for (const e of tr.effects) {
              if (e.is(set)) {
                const ms = e.value.filter((l) => l >= 1 && l <= tr.state.doc.lines).sort((a, b) => a - b)
                return Decoration.set(ms.map((l) => Decoration.line({ class: cls }).range(tr.state.doc.line(l).from)), true)
              }
            }
            return deco.map(tr.changes)
          },
          provide: (f) => EV.decorations.from(f),
        })
        return { set, field }
      }
      const err = lineMarks('cm-err-line')
      const act = lineMarks('cm-run-line')
      const v = new EV({
        parent: host.current,
        state: EditorState.create({
          doc: latest.current,
          extensions: [
            basicSetup,
            keymap.of([
              { key: 'Mod-Enter', preventDefault: true, run: () => (cb.current.onRun?.(), true) },
              commands.indentWithTab,
            ]),
            lang.StreamLanguage.define(mode),
            lang.indentUnit.of('    '),
            EditorState.tabSize.of(4),
            lang.syntaxHighlighting(style),
            err.field,
            act.field,
            EditorState.readOnly.of(readOnly),
            // Shown code (beside an animation, a solution) wraps so nothing is cut off; editable code scrolls.
            ...(readOnly ? [EV.lineWrapping] : []),
            EV.editable.of(!readOnly),
            EV.contentAttributes.of({ 'aria-label': label }),
            EV.updateListener.of((u) => {
              if (u.docChanged) cb.current.onChange?.(u.state.doc.toString())
            }),
            EV.theme({}, { dark: true }),
          ],
        }),
      })
      view.current = v
      fx.current = {
        errors: (l) => v.dispatch({ effects: err.set.of(l) }),
        active: (l) => {
          v.dispatch({ effects: act.set.of(l ? [l] : []) })
          if (l && l <= v.state.doc.lines) {
            const pos = v.state.doc.line(l).from
            v.dispatch({ effects: EV.scrollIntoView(pos, { y: 'nearest' }) })
          }
        },
      }
      fx.current.errors?.(errorLines)
      fx.current.active?.(activeLine)
    })()
    return () => {
      destroyed = true
      view.current?.destroy()
      view.current = null
    }
    // Created once; value, marks and lines are pushed in below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const v = view.current
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } })
  }, [value])
  useEffect(() => fx.current.errors?.(errorLines), [errorLines])
  useEffect(() => fx.current.active?.(activeLine), [activeLine])

  return <div className={`lc-code ${readOnly ? 'ro' : ''}`} ref={host} style={minHeight ? { minHeight } : undefined} />
}
