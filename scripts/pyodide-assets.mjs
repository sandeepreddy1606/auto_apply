/**
 * The Python course runs Python in the browser on Pyodide (CPython compiled to
 * WebAssembly, MPL-2.0). Its runtime is served from /public/pyodide, copied
 * from node_modules/pyodide (not committed), and loaded by the worker in
 * public/python/python-worker.mjs.
 *
 * Runs before `npm run build` and `npm run dev`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public', 'pyodide')
const PKG = path.join(ROOT, 'node_modules', 'pyodide')
const FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']

fs.mkdirSync(OUT, { recursive: true })
for (const f of FILES) {
  const from = path.join(PKG, f)
  const to = path.join(OUT, f)
  if (!fs.existsSync(from)) {
    console.warn(`[pyodide-assets] ${f} not found in node_modules: run npm install`)
    continue
  }
  if (!fs.existsSync(to) || fs.statSync(to).size !== fs.statSync(from).size) fs.copyFileSync(from, to)
}
fs.writeFileSync(
  path.join(OUT, 'NOTICE.txt'),
  'Pyodide (https://pyodide.org), copied from the npm package "pyodide".\nLicensed under the Mozilla Public License 2.0: https://github.com/pyodide/pyodide/blob/main/LICENSE\nIt includes CPython (PSF License) and other components under their own licenses.\n',
)
