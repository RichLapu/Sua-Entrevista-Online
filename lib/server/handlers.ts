import 'server-only'
import { ApiKey, BYOK_HEADER, EvaluateRequest, GenerateRequest } from '@/lib/ai/contracts'
import { GeminiProvider } from '@/lib/ai/gemini-provider'
import type { AIProvider, ModelTier } from '@/lib/ai/provider'
import { evaluateAnswer, generateTest } from '@/lib/ai/service'
import type { ZodType } from 'zod'
import { serverEnv } from './env'
import { clientIp, errorResponse, handleError, isSameOrigin, json, readJson } from './http'
import { type RateLimiter, createRateLimiter } from './rate-limit'

export type ProviderFactory = (
  apiKey: string,
  models: Record<ModelTier, string>,
  fallbackModel?: string,
) => AIProvider

export type HandlerDeps = {
  createProvider: ProviderFactory
  rateLimit: RateLimiter
  env: () => { apiKey?: string; models: Record<ModelTier, string>; fallbackModel?: string }
  timeoutMs: number
}

const defaultDeps = (timeoutMs: number): HandlerDeps => ({
  createProvider: (apiKey, models, fallbackModel) =>
    new GeminiProvider({ apiKey, models, fallbackModel }),
  // 12 por minuto por IP: folga para uma entrevista, freio para rajadas.
  rateLimit: createRateLimiter({ limit: 12, windowMs: 60_000 }),
  env: serverEnv,
  timeoutMs,
})

/**
 * Passos comuns às duas rotas: origem, rate limit, chave (BYOK ou do servidor), corpo.
 * Rotas stateless: nada é guardado entre requisições.
 */
async function prepare<T>(
  request: Request,
  deps: HandlerDeps,
  schema: ZodType<T>,
  maxBytes: number,
): Promise<{ ok: true; provider: AIProvider; data: T } | { ok: false; response: Response }> {
  if (!isSameOrigin(request)) return { ok: false, response: errorResponse('bad_request') }

  const limited = deps.rateLimit(clientIp(request))
  if (!limited.ok) {
    return {
      ok: false,
      response: errorResponse('rate_limited', { retryAfterSeconds: limited.retryAfterSeconds }),
    }
  }

  const env = deps.env()
  const byok = request.headers.get(BYOK_HEADER)
  let apiKey = env.apiKey
  if (byok) {
    const parsed = ApiKey.safeParse(byok)
    if (!parsed.success) return { ok: false, response: errorResponse('invalid_key') }
    apiKey = parsed.data
  }
  if (!apiKey) return { ok: false, response: errorResponse('misconfigured') }

  const body = await readJson(request, schema, maxBytes)
  if (!body.ok) return body
  return {
    ok: true,
    provider: deps.createProvider(apiKey, env.models, env.fallbackModel),
    data: body.data,
  }
}

function timeoutSignal(request: Request, ms: number): AbortSignal {
  return AbortSignal.any([request.signal, AbortSignal.timeout(ms)])
}

export function createGenerateHandler(deps: HandlerDeps = defaultDeps(50_000)) {
  return async function POST(request: Request): Promise<Response> {
    // Cabe o anúncio e o currículo (até 5.000 caracteres cada).
    const ready = await prepare(request, deps, GenerateRequest, 32 * 1024)
    if (!ready.ok) return ready.response
    try {
      const result = await generateTest(
        ready.provider,
        ready.data.config,
        timeoutSignal(request, deps.timeoutMs),
      )
      if (result.status === 'needs_clarification') {
        return errorResponse('needs_clarification', { detail: result.reason })
      }
      return json({ questions: result.questions, profile: result.profile })
    } catch (error) {
      return handleError(error, 'generate')
    }
  }
}

export function createEvaluateHandler(deps: HandlerDeps = defaultDeps(40_000)) {
  return async function POST(request: Request): Promise<Response> {
    const ready = await prepare(request, deps, EvaluateRequest, 32 * 1024)
    if (!ready.ok) return ready.response
    try {
      const evaluation = await evaluateAnswer(
        ready.provider,
        ready.data,
        timeoutSignal(request, deps.timeoutMs),
      )
      return json({ evaluation })
    } catch (error) {
      return handleError(error, 'evaluate')
    }
  }
}
