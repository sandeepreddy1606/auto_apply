/** Shared AI request and error types, kept apart so providers don't import each other. */

export interface LlmRequest {
  purpose: string
  system: string
  prompt: string
  schema: object
}

export class LlmError extends Error {
  code: 'not_installed' | 'not_logged_in' | 'limit' | 'cap' | 'timeout' | 'invalid' | 'failed'

  constructor(code: LlmError['code'], message: string) {
    super(message)
    this.name = 'LlmError'
    this.code = code
  }
}
