import 'server-only'
import type { ZodType } from 'zod'
import { ApiErrorBody } from '@/lib/ai/contracts'
import { AIError, HTTP_STATUS, isRetryable } from '@/lib/ai/errors'
import type { AppErrorCode } from '@/lib/schemas'

const NO_STORE = { 'Cache-Control': 'no-store' }

export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { ...NO_STORE, ...headers } })
}

export function errorResponse(
  code: AppErrorCode,
  extra: { detail?: string; retryAfterSeconds?: number } = {},
) {
  const body: ApiErrorBody = { error: { code, retryable: isRetryable(code), ...extra } }
  const headers: Record<string, string> = extra.retryAfterSeconds
    ? { 'Retry-After': String(extra.retryAfterSeconds) }
    : {}
  return json(body, HTTP_STATUS[code], headers)
}

/**
 * Só aceita chamadas da própria origem. Navegadores mandam Sec-Fetch-Site e Origin;
 * scripts fora do navegador podem forjar isso, então é defesa contra uso em outros sites,
 * não autenticação.
 */
export function isSameOrigin(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return false
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/** Lê o corpo com limite de tamanho e valida com Zod. Nunca loga o conteúdo. */
export async function readJson<T>(
  request: Request,
  schema: ZodType<T>,
  maxBytes: number,
): Promise<{ ok: true; data: T } | { ok: false; response: Response }> {
  const bad = () => ({ ok: false as const, response: errorResponse('bad_request') })

  if (!request.headers.get('content-type')?.includes('application/json')) return bad()
  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > maxBytes) return bad()

  let text: string
  try {
    text = await request.text()
  } catch {
    return bad()
  }
  if (new TextEncoder().encode(text).length > maxBytes) return bad()

  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return bad()
  }
  const parsed = schema.safeParse(body)
  return parsed.success ? { ok: true, data: parsed.data } : bad()
}

export function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

/** Converte qualquer falha em resposta. Loga só o código (sem prompt nem resposta). */
export function handleError(error: unknown, route: string): Response {
  if (error instanceof AIError) {
    console.warn(`[${route}] ${error.code}`)
    return errorResponse(error.code, { retryAfterSeconds: error.retryAfterSeconds })
  }
  console.error(`[${route}] erro inesperado`, error instanceof Error ? error.name : typeof error)
  return errorResponse('server')
}
