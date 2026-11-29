/**
 * What customers see about the AI. The product's assistant is "the AI": which
 * provider or model runs it is the owner's business, so customer-facing text
 * never names it, and technical errors become plain, friendly messages. The
 * owner (and the single-user local app) still sees the real detail, to fix it.
 */
import { isOwner } from '@/lib/server/tenant'

import type { LlmError } from './errors'

/** The owner, or anyone on the local single-user app. */
export const isAdmin = isOwner

export const AI_BUSY = 'The AI assistant is busy right now. Please try again in a minute.'
export const AI_LIMIT = 'The AI assistant has reached today’s limit. Please try again tomorrow.'

/** The text a customer sees for an AI failure. */
export function customerMessage(code: LlmError['code']): string {
  return code === 'cap' ? AI_LIMIT : AI_BUSY
}
