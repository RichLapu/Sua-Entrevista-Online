import type { AppErrorCode } from '@/lib/schemas'

/** Códigos que valem a pena tentar de novo sem mudar nada. */
const RETRYABLE: ReadonlySet<AppErrorCode> = new Set([
  'network',
  'timeout',
  'rate_limited',
  'invalid_response',
  'blocked',
  'interrupted',
  'server',
])

export function isRetryable(code: AppErrorCode): boolean {
  return RETRYABLE.has(code)
}

/**
 * Erro do lado do servidor ao falar com a IA. Carrega só o código e metadados:
 * nunca o conteúdo do prompt ou da resposta, para não vazar dados em logs.
 */
export class AIError extends Error {
  readonly code: AppErrorCode
  readonly retryAfterSeconds?: number

  constructor(code: AppErrorCode, options: { retryAfterSeconds?: number; cause?: unknown } = {}) {
    super(code, { cause: options.cause })
    this.name = 'AIError'
    this.code = code
    this.retryAfterSeconds = options.retryAfterSeconds
  }
}

/** Status HTTP que a rota devolve para cada código. */
export const HTTP_STATUS: Record<AppErrorCode, number> = {
  bad_request: 400,
  invalid_key: 401,
  needs_clarification: 422,
  rate_limited: 429,
  blocked: 422,
  invalid_response: 502,
  server: 502,
  network: 502,
  timeout: 504,
  misconfigured: 503,
  interrupted: 500,
}
