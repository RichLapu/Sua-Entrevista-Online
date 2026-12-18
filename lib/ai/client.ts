import type { ZodType } from 'zod'
import { t } from '@/lib/i18n'
import type { AppError, AppErrorCode, Evaluation, TestSetup } from '@/lib/schemas'
import { readApiKey } from '@/lib/storage/byok'
import {
  ApiErrorBody,
  BYOK_HEADER,
  type EvaluateRequest,
  EvaluateResponse,
  GenerateResponse,
} from './contracts'
import { isRetryable } from './errors'

/**
 * Cliente do navegador para as rotas de IA. Nunca lança: sempre devolve um resultado
 * com um AppError pronto para a interface, para a UI oferecer "Tentar de novo"
 * sem perder nada do que a pessoa digitou.
 */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: AppError }

type Options = {
  signal?: AbortSignal
  fetch?: typeof fetch
  apiKey?: string | null
  timeoutMs?: number
}

/** Devolve as questões e o cargo e nível do teste (identificados no anúncio quando faltavam). */
export function requestGeneration(
  config: TestSetup,
  options?: Options,
): Promise<ApiResult<GenerateResponse>> {
  return post('/api/generate', { config }, GenerateResponse, options)
}

export function requestEvaluation(
  input: EvaluateRequest,
  options?: Options,
): Promise<ApiResult<Evaluation>> {
  return post('/api/evaluate', input, EvaluateResponse, options).then((r) =>
    r.ok ? { ok: true, data: r.data.evaluation } : r,
  )
}

export function appError(code: AppErrorCode, detail?: string): AppError {
  return { code, message: detail ?? t.errors[code], retryable: isRetryable(code) }
}

async function post<T>(
  path: string,
  body: unknown,
  schema: ZodType<T>,
  options: Options = {},
): Promise<ApiResult<T>> {
  const doFetch = options.fetch ?? fetch
  const apiKey = options.apiKey !== undefined ? options.apiKey : readApiKey()
  // Um pouco acima do maxDuration do servidor, para receber o erro dele quando houver.
  const timeout = AbortSignal.timeout(options.timeoutMs ?? 65_000)
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout

  let response: Response
  try {
    response = await doFetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(apiKey && { [BYOK_HEADER]: apiKey }) },
      body: JSON.stringify(body),
      signal,
    })
  } catch (error) {
    const aborted =
      error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')
    return { ok: false, error: appError(aborted ? 'timeout' : 'network') }
  }

  let json: unknown
  try {
    json = await response.json()
  } catch {
    return { ok: false, error: appError(response.ok ? 'invalid_response' : 'server') }
  }

  if (!response.ok) {
    const parsed = ApiErrorBody.safeParse(json)
    if (!parsed.success) return { ok: false, error: appError('server') }
    const { code, detail } = parsed.data.error
    return { ok: false, error: appError(code, code === 'needs_clarification' ? detail : undefined) }
  }

  const parsed = schema.safeParse(json)
  return parsed.success
    ? { ok: true, data: parsed.data }
    : { ok: false, error: appError('invalid_response') }
}
