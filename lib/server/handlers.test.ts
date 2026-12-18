import { afterEach, describe, expect, it, vi } from 'vitest'
import { BYOK_HEADER, type EvaluateRequest } from '@/lib/ai/contracts'
import { AIError } from '@/lib/ai/errors'
import {
  FakeProvider,
  rawEvaluation,
  rawGeneration,
  rawMultipleChoice,
  rawTrueFalse,
} from '@/lib/test/fake-provider'
import { interviewQuestions, quizConfig, withoutProfile } from '@/lib/test/fixtures'
import { type HandlerDeps, createEvaluateHandler, createGenerateHandler } from './handlers'
import { createRateLimiter } from './rate-limit'

const SERVER_KEY = 'server-key-aaaaaaaaaaaaaaaaaaaa'
const config = { ...quizConfig, questionCount: 3 }
const okGeneration = rawGeneration([rawMultipleChoice(), rawTrueFalse(), rawTrueFalse()])

function deps(queue: (string | Error)[], overrides: Partial<HandlerDeps> = {}) {
  const provider = new FakeProvider(queue)
  const createProvider = vi.fn(() => provider)
  const d: HandlerDeps = {
    createProvider,
    rateLimit: createRateLimiter({ limit: 100, windowMs: 60_000 }),
    env: () => ({ apiKey: SERVER_KEY, models: { fast: 'f', eval: 'e' } }),
    timeoutMs: 5_000,
    ...overrides,
  }
  return { deps: d, provider, createProvider }
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('http://localhost:3000/api/x', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost:3000', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

afterEach(() => vi.restoreAllMocks())

describe('POST /api/generate', () => {
  it('gera o teste com a chave do servidor', async () => {
    const { deps: d, createProvider } = deps([okGeneration])
    const res = await createGenerateHandler(d)(post({ config }))
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    const body = await res.json()
    expect(body.questions).toHaveLength(3)
    expect(body.profile).toEqual({ role: config.role, level: config.level })
    expect(createProvider).toHaveBeenCalledWith(SERVER_KEY, { fast: 'f', eval: 'e' }, undefined)
  })

  it('aceita só o anúncio e devolve o cargo e o nível lidos nele', async () => {
    const rest = withoutProfile(config)
    const fromPosting = rawGeneration([rawMultipleChoice(), rawTrueFalse(), rawTrueFalse()], {
      role: 'Desenvolvedor(a) Web Fullstack',
      level: 'pleno',
    })
    const { deps: d } = deps([fromPosting])
    const res = await createGenerateHandler(d)(
      post({ config: { ...rest, jobPosting: 'Desenvolvedor(a) Web Fullstack, Pleno, PHP' } }),
    )
    expect(res.status).toBe(200)
    expect((await res.json()).profile).toEqual({
      role: 'Desenvolvedor(a) Web Fullstack',
      level: 'pleno',
    })
  })

  it('sem anúncio, recusa pedido sem cargo', async () => {
    const { deps: d } = deps([okGeneration])
    const res = await createGenerateHandler(d)(
      post({ config: { ...withoutProfile(config), level: config.level } }),
    )
    expect(res.status).toBe(400)
  })

  it('usa a chave do usuário (BYOK) quando enviada', async () => {
    const byok = 'user-key-bbbbbbbbbbbbbbbbbbbbbbb'
    const { deps: d, createProvider } = deps([okGeneration])
    await createGenerateHandler(d)(post({ config }, { [BYOK_HEADER]: byok }))
    expect(createProvider).toHaveBeenCalledWith(byok, expect.anything(), undefined)
  })

  it('rejeita chave BYOK com formato inválido', async () => {
    const { deps: d } = deps([okGeneration])
    const res = await createGenerateHandler(d)(post({ config }, { [BYOK_HEADER]: 'curta' }))
    expect(res.status).toBe(401)
    expect((await res.json()).error.code).toBe('invalid_key')
  })

  it('sem chave no servidor nem do usuário, responde misconfigured', async () => {
    const { deps: d } = deps([], { env: () => ({ models: { fast: 'f', eval: 'e' } }) })
    const res = await createGenerateHandler(d)(post({ config }))
    expect(res.status).toBe(503)
    expect((await res.json()).error).toEqual({ code: 'misconfigured', retryable: false })
  })

  it.each([
    ['corpo inválido', post({ config: { ...config, role: '' } })],
    ['JSON quebrado', post('{nope')],
    ['corpo grande demais', post({ config, padding: 'x'.repeat(40_000) })],
    ['outra origem', post({ config }, { origin: 'https://malicioso.example' })],
    ['requisição cross-site', post({ config }, { 'sec-fetch-site': 'cross-site' })],
  ])('rejeita %s com 400 sem chamar a IA', async (_name, request) => {
    const { deps: d, createProvider } = deps([okGeneration])
    const res = await createGenerateHandler(d)(request)
    expect(res.status).toBe(400)
    expect(createProvider).not.toHaveBeenCalled()
  })

  it('aplica o rate limit por IP', async () => {
    const { deps: d } = deps([okGeneration, okGeneration], {
      rateLimit: createRateLimiter({ limit: 1, windowMs: 60_000 }),
    })
    const handler = createGenerateHandler(d)
    const headers = { 'x-forwarded-for': '1.2.3.4' }
    expect((await handler(post({ config }, headers))).status).toBe(200)
    const limited = await handler(post({ config }, headers))
    expect(limited.status).toBe(429)
    expect(limited.headers.get('retry-after')).toBe('60')
  })

  it('pedido de ajuste da vaga vira 422 com o texto da IA', async () => {
    const raw = rawGeneration([], {
      status: 'needs_clarification',
      clarification: 'Informe uma profissão.',
    })
    const { deps: d } = deps([raw])
    const res = await createGenerateHandler(d)(post({ config }))
    expect(res.status).toBe(422)
    expect((await res.json()).error).toEqual({
      code: 'needs_clarification',
      retryable: false,
      detail: 'Informe uma profissão.',
    })
  })

  it('limite do Gemini vira 429 com Retry-After e não loga conteúdo', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { deps: d } = deps([new AIError('rate_limited', { retryAfterSeconds: 30 })])
    const res = await createGenerateHandler(d)(
      post({ config: { ...config, role: 'Segredo Profissional' } }),
    )
    expect(res.status).toBe(429)
    expect(res.headers.get('retry-after')).toBe('30')
    expect(warn).toHaveBeenCalledWith('[generate] rate_limited')
    expect(JSON.stringify(warn.mock.calls)).not.toContain('Segredo')
  })

  it('erro inesperado vira 502 genérico', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { deps: d } = deps([new Error('kaboom com dados')])
    const res = await createGenerateHandler(d)(post({ config }))
    expect(res.status).toBe(502)
    expect(await res.text()).not.toContain('kaboom')
  })
})

describe('POST /api/evaluate', () => {
  const question = interviewQuestions[0]!
  const body = {
    context: { level: 'junior', role: 'Enfermeiro', language: 'pt-BR' },
    question,
    answer: 'Avalio a gravidade primeiro.',
  } as EvaluateRequest

  it('avalia uma resposta aberta', async () => {
    const { deps: d } = deps([rawEvaluation()])
    const res = await createEvaluateHandler(d)(post(body))
    expect(res.status).toBe(200)
    expect((await res.json()).evaluation.score).toBe(6.8)
  })

  it('recusa questões objetivas (corrigidas no navegador) e resposta vazia', async () => {
    const { deps: d, createProvider } = deps([rawEvaluation()])
    const handler = createEvaluateHandler(d)
    const mc = {
      id: 'q1',
      type: 'true_false',
      competency: 'x',
      prompt: 'y',
      correctAnswer: true,
      explanation: 'z',
    }
    expect((await handler(post({ ...body, question: mc }))).status).toBe(400)
    expect((await handler(post({ ...body, answer: '   ' }))).status).toBe(400)
    expect(createProvider).not.toHaveBeenCalled()
  })
})
