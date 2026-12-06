/**
 * Test videos for the browser's fake camera (Chrome's
 * --use-file-for-fake-video-capture), so the face checks can be exercised
 * end to end: one face that sways a little, or two faces that move
 * independently. Built from MediaPipe's public sample portrait, downloaded
 * once into the system temp folder (never into the repo).
 *
 *   import { faceVideo } from './face-video.mjs'
 *   const file = await faceVideo(2)   // path to a .y4m
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import sharp from 'sharp'

const PORTRAIT_URL = 'https://storage.googleapis.com/mediapipe-assets/portrait.jpg'
const W = 640
const H = 480
const FRAMES = 30
const FPS = 15

async function portrait() {
  const dir = path.join(os.tmpdir(), 'aa-face-fixture')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, 'portrait.jpg')
  if (!fs.existsSync(file)) {
    const res = await fetch(PORTRAIT_URL)
    if (!res.ok) throw new Error(`portrait download failed: ${res.status}`)
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
  }
  return file
}

/** RGB (packed) to Y4M 4:2:0 (JPEG full-range BT.601). */
function yuv420(rgb) {
  const y = Buffer.alloc(W * H)
  const u = Buffer.alloc((W / 2) * (H / 2))
  const v = Buffer.alloc((W / 2) * (H / 2))
  const clamp = (x) => (x < 0 ? 0 : x > 255 ? 255 : Math.round(x))
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const o = (j * W + i) * 3
      y[j * W + i] = clamp(0.299 * rgb[o] + 0.587 * rgb[o + 1] + 0.114 * rgb[o + 2])
    }
  }
  for (let j = 0; j < H / 2; j++) {
    for (let i = 0; i < W / 2; i++) {
      let r = 0, g = 0, b = 0
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const o = ((j * 2 + dy) * W + (i * 2 + dx)) * 3
        r += rgb[o]; g += rgb[o + 1]; b += rgb[o + 2]
      }
      r /= 4; g /= 4; b /= 4
      u[j * (W / 2) + i] = clamp(128 - 0.168736 * r - 0.331264 * g + 0.5 * b)
      v[j * (W / 2) + i] = clamp(128 + 0.5 * r - 0.418688 * g - 0.081312 * b)
    }
  }
  return Buffer.concat([y, u, v])
}

/** A .y4m with `faces` (1 or 2) faces; cached in the temp folder. */
export async function faceVideo(faces = 1) {
  const out = path.join(os.tmpdir(), 'aa-face-fixture', `faces-${faces}.y4m`)
  if (fs.existsSync(out)) return out
  const src = await portrait()
  // Head and shoulders.
  const head = await sharp(src).extract({ left: 200, top: 0, width: 420, height: 520 }).toBuffer()
  const big = await sharp(head).resize({ height: faces === 1 ? 470 : 300 }).toBuffer()
  const meta = await sharp(big).metadata()
  const parts = [Buffer.from(`YUV4MPEG2 W${W} H${H} F${FPS}:1 Ip A1:1 C420jpeg\n`)]
  for (let f = 0; f < FRAMES; f++) {
    const sway = Math.round(Math.sin((f / FRAMES) * Math.PI * 2) * 4)
    const layers = faces === 1
      ? [{ input: big, left: Math.round((W - meta.width) / 2) + sway, top: H - meta.height + Math.abs(sway) }]
      : [
        { input: big, left: 20 + sway, top: H - meta.height },
        // The second person moves on their own.
        { input: big, left: W - meta.width - 20 + Math.round(Math.sin((f / FRAMES) * Math.PI * 4) * 22), top: H - meta.height - 10 },
      ]
    const rgb = await sharp({ create: { width: W, height: H, channels: 3, background: { r: 92, g: 84, b: 78 } } })
      .composite(layers)
      .removeAlpha()
      .raw()
      .toBuffer()
    parts.push(Buffer.from('FRAME\n'), yuv420(rgb))
  }
  fs.writeFileSync(out, Buffer.concat(parts))
  return out
}
