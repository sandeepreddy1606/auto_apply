/**
 * The text of an uploaded resume file (server only).
 *   PDF   pdftotext -layout (keeps right-aligned dates on their line)
 *   DOCX  word/document.xml from the zip, one line per paragraph
 *   TXT   as is
 * No third-party parsers: the zip reader below handles the plain deflate
 * archives Word writes.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'

import { findTool, runTool } from '@/lib/setup/tools'

export class UnreadableFileError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UnreadableFileError'
  }
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

/** One file out of a zip archive, or null. Supports stored and deflated entries. */
export function unzipEntry(buf: Buffer, name: string): Buffer | null {
  // End of central directory: signature 0x06054b50, within the last 64 KB.
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) return null
  const entries = buf.readUInt16LE(eocd + 10)
  let p = buf.readUInt32LE(eocd + 16)
  for (let n = 0; n < entries && p + 46 <= buf.length; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) return null
    const method = buf.readUInt16LE(p + 10)
    const size = buf.readUInt32LE(p + 20)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    const local = buf.readUInt32LE(p + 42)
    const entryName = buf.toString('utf8', p + 46, p + 46 + nameLen)
    if (entryName === name) {
      if (buf.readUInt32LE(local) !== 0x04034b50) return null
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
      const data = buf.subarray(start, start + size)
      if (method === 0) return Buffer.from(data)
      if (method === 8) return zlib.inflateRawSync(data, { maxOutputLength: 20 * 1024 * 1024 })
      return null
    }
    p += 46 + nameLen + extraLen + commentLen
  }
  return null
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

/** Word XML → text, one line per paragraph; list items keep a bullet mark. */
export function docxXmlToText(xml: string): string {
  return xml
    .replace(/<w:p[ >][\s\S]*?<\/w:p>/g, (p) => {
      const isList = /<w:numPr>/.test(p)
      const text = p
        .replace(/<w:tab\/>/g, '\t')
        .replace(/<w:br\/>/g, '\n')
        .replace(/<[^>]+>/g, '')
      return `${isList ? '• ' : ''}${text}\n`
    })
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, e: string) => ENTITIES[e])
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
}

export interface FileText {
  text: string
  /** PDF text: long lines are wrapped and must be joined back. */
  wrapped: boolean
}

export async function fileToText(buf: Buffer, filename: string): Promise<FileText> {
  if (buf.length > MAX_UPLOAD_BYTES) throw new UnreadableFileError('That file is larger than 5 MB.')
  const ext = path.extname(filename).toLowerCase()
  if (ext === '.txt' || ext === '.md') return { text: buf.toString('utf8'), wrapped: false }
  if (ext === '.docx') {
    const xml = unzipEntry(buf, 'word/document.xml')
    if (!xml) throw new UnreadableFileError('That Word file couldn’t be opened. Save it again as .docx or PDF and retry.')
    return { text: docxXmlToText(xml.toString('utf8')), wrapped: false }
  }
  if (ext === '.pdf') {
    if (buf.subarray(0, 5).toString('latin1') !== '%PDF-') throw new UnreadableFileError('That doesn’t look like a PDF file.')
    const bin = findTool('pdftotext')
    if (!bin) throw new UnreadableFileError('PDF reading isn’t available right now. Upload a Word file, or paste your resume text.')
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aa-upload-'))
    try {
      const file = path.join(dir, 'resume.pdf')
      fs.writeFileSync(file, buf)
      const r = await runTool(bin, ['-layout', '-enc', 'UTF-8', '-l', '6', file, '-'], { timeoutMs: 30_000 })
      if (r.code !== 0) throw new UnreadableFileError('That PDF couldn’t be read. Try another copy, or paste your resume text.')
      if (r.stdout.replace(/\s/g, '').length < 80) {
        throw new UnreadableFileError('That PDF looks like a scanned image, so its text can’t be read. Upload the original file, or paste your resume text.')
      }
      return { text: r.stdout, wrapped: true }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
  throw new UnreadableFileError('Upload a PDF or Word (.docx) file, or paste your resume text.')
}
