/**
 * Runs Python in the browser: Pyodide (CPython compiled to WebAssembly) in a
 * worker, so a run that goes on too long can be stopped by ending the worker.
 * Nothing leaves the browser.
 *
 *   in   { id, warm: true }                       load Pyodide now
 *        { id, source, stdin?, filename? }        run a program (a fresh namespace each time)
 *   out  { id, phase: 'running' }                 the program has started (the time limit counts from here)
 *        { id, done: true, stdout, traceback }    finished; traceback is '' when it ran cleanly
 *        { id, done: true, stdout, fatal }        the interpreter itself broke (this worker closes)
 */
import { loadPyodide } from '/pyodide/pyodide.mjs'

let ready = null
const boot = () => (ready ??= loadPyodide({ indexURL: '/pyodide/' }))

self.onmessage = async (e) => {
  const { id, warm, source, stdin, filename } = e.data
  let py
  try {
    py = await boot()
  } catch (err) {
    self.postMessage({ id, done: true, stdout: '', fatal: `Python couldn’t start in this browser: ${err?.message ?? err}` })
    self.close()
    return
  }
  if (warm) return

  let out = ''
  const dec = new TextDecoder()
  const write = (buf) => {
    out += dec.decode(buf, { stream: true })
    return buf.length
  }
  py.setStdout({ write })
  py.setStderr({ write })
  const lines = String(stdin ?? '').split('\n')
  if (lines.length && lines[lines.length - 1] === '') lines.pop()
  py.setStdin({ stdin: () => (lines.length ? lines.shift() : undefined) })

  self.postMessage({ id, phase: 'running' })
  const ns = py.globals.get('dict')()
  try {
    py.runPython(source, { globals: ns, filename: filename ?? 'main.py' })
    py.runPython('import sys\nsys.stdout.flush()\nsys.stderr.flush()')
    self.postMessage({ id, done: true, stdout: out, traceback: '' })
  } catch (err) {
    try {
      py.runPython('import sys\nsys.stdout.flush()\nsys.stderr.flush()')
    } catch {}
    if (err && err.type) {
      // A Python exception: its message is the traceback. The learner's prints to
      // stderr are mixed in with stdout above; the traceback comes separately.
      self.postMessage({ id, done: true, stdout: out, traceback: String(err.message) })
    } else {
      // A JavaScript error (deep recursion overflowing the browser's stack, out of memory):
      // the interpreter may be broken, so report it and start fresh next time.
      const msg = String(err?.message ?? err)
      const fatal = /call stack|recursion/i.test(msg) ? 'RecursionError: the recursion went too deep for the browser' : msg
      self.postMessage({ id, done: true, stdout: out, fatal })
      self.close()
    }
  } finally {
    try {
      ns.destroy()
    } catch {}
  }
}
