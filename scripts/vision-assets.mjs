/**
 * The interview's face analysis runs in the browser (MediaPipe Face
 * Landmarker), so its engine and model are served from /public/mediapipe:
 *
 *   wasm/vision_wasm_internal.{js,wasm}  copied from node_modules (not committed)
 *   face_landmarker.task                 committed; checked against its SHA-256
 *
 * Runs before `npm run build` and `npm run dev`. If the model is missing it is
 * downloaded from Google's model storage and must match the pinned hash.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public', 'mediapipe')
const PKG = path.join(ROOT, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm')
const MODEL = path.join(OUT, 'face_landmarker.task')
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const MODEL_SHA256 = '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff'

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')

fs.mkdirSync(path.join(OUT, 'wasm'), { recursive: true })
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  const from = path.join(PKG, f)
  const to = path.join(OUT, 'wasm', f)
  if (!fs.existsSync(from)) {
    console.warn(`[vision-assets] ${f} not found in node_modules: run npm install`)
    continue
  }
  if (!fs.existsSync(to) || fs.statSync(to).size !== fs.statSync(from).size) fs.copyFileSync(from, to)
}

if (!fs.existsSync(MODEL)) {
  console.log('[vision-assets] downloading the face model…')
  const res = await fetch(MODEL_URL)
  if (!res.ok) throw new Error(`[vision-assets] download failed: ${res.status}`)
  fs.writeFileSync(MODEL, Buffer.from(await res.arrayBuffer()))
}
const got = sha(MODEL)
if (got !== MODEL_SHA256) {
  fs.rmSync(MODEL)
  throw new Error(`[vision-assets] face model hash mismatch (${got}); removed it`)
}
