// Compiles and runs Java in a Web Worker (teavm-javac: javac and TeaVM, in
// WebAssembly). Loaded by components/learn/javaRunner.ts. Code never leaves
// the browser. One job at a time:
//   in   { id, source, fileName, mainClass }
//   out  { id, phase: 'running' }                       compiled; the program starts now
//        { id, done: true, compileErrors?, stdout, crashed?, ms }
import { load } from './compiler.wasm-runtime.js'

let compiler = null
let sink = []

async function init() {
  const teavm = await load('./compiler.wasm')
  const c = teavm.exports.createCompiler()
  const [sdk, rt] = await Promise.all([
    fetch('./compile-classlib-teavm.bin').then((r) => r.arrayBuffer()),
    fetch('./runtime-classlib-teavm.bin').then((r) => r.arrayBuffer()),
  ])
  c.setSdk(new Int8Array(sdk))
  c.setTeaVMClasslib(new Int8Array(rt))
  c.onDiagnostic((d) => sink.push(d))
  return c
}

const MAX_OUT = 200000

self.onmessage = async (e) => {
  const { id, source, fileName, mainClass, warm } = e.data
  const t0 = performance.now()
  try {
    compiler ??= await init()
    if (warm) {
      self.postMessage({ id, done: true, warm: true, stdout: '', ms: performance.now() - t0 })
      return
    }
    const diags = []
    sink = diags
    compiler.clearSourceFiles()
    compiler.clearOutputFiles()
    compiler.addSourceFile(fileName, source)
    const compiled = compiler.compile()
    const errors = diags
      .filter((d) => d.severity === 'error')
      .map((d) => ({ line: Number(d.lineNumber) || 0, message: String(d.message) }))
    if (!compiled || errors.length) {
      self.postMessage({ id, done: true, compileErrors: errors.length ? errors : [{ line: 0, message: 'Compilation failed.' }], stdout: '', ms: performance.now() - t0 })
      return
    }
    const built = await compiler.generateWebAssembly({ outputName: 'app', mainClass })
    if (!built) {
      const more = diags.filter((d) => d.severity === 'error').map((d) => ({ line: Number(d.lineNumber) || 0, message: `This Java feature isn’t available in the browser: ${String(d.message)}` }))
      self.postMessage({ id, done: true, compileErrors: more.length ? more : [{ line: 0, message: 'This program uses something the in-browser Java can’t run.' }], stdout: '', ms: performance.now() - t0 })
      return
    }
    const wasm = compiler.getWebAssemblyOutputFile('app.wasm')
    let out = ''
    let app
    const put = (ch) => {
      if (out.length < MAX_OUT) out += String.fromCharCode(ch)
    }
    try {
      app = await load(wasm, {
        installImports(imports) {
          imports.teavmConsole.putcharStdout = put
          imports.teavmConsole.putcharStderr = put
        },
      })
    } catch (err) {
      // A known gap in the in-browser compiler: a method that can never return (while (true) with no way out).
      self.postMessage({ id, done: true, stdout: '', buildFailed: true, crashed: `The in-browser Java couldn’t build this program. This usually means a method can never finish (for example while (true) with no break or return inside). Give the loop a way out, or run it on the full JDK. (${String((err && err.message) || err).slice(0, 160)})`, ms: performance.now() - t0 })
      return
    }
    self.postMessage({ id, phase: 'running' })
    let crashed
    try {
      app.exports.main([])
    } catch (err) {
      crashed = String((err && err.message) || err)
    }
    self.postMessage({ id, done: true, stdout: out, crashed, ms: performance.now() - t0 })
  } catch (err) {
    self.postMessage({ id, done: true, stdout: '', crashed: `The Java runner failed to start: ${String((err && err.message) || err)}`, ms: performance.now() - t0 })
  }
}
