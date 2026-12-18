import { describe, expect, it, vi } from 'vitest'
import { quizConfig, quizQuestions } from '@/lib/test/fixtures'
import { requestGeneration } from './client'
import { BYOK_HEADER } from './contracts'

function fakeFetch(status: number, body: unknown) {
  return vi.fn(
    async (_url: RequestInfo | URL, _init?: RequestInit) =>
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
  )
}

describe('cliente da API', () => {
  it('devolve as questões validadas e o cargo e nível do teste', async () => {
    const profile = { role: quizConfig.role, level: quizConfig.level }
    const fetch = fakeFetch(200, { questions: quizQuestions, profile })
    const result = await requestGeneration(quizConfig, { fetch, apiKey: null })
    expect(result).toEqual({ ok: true, data: { questions: quizQuestions, profile } })
    const [url, init] = fetch.mock.calls[0]!
    expect(url).toBe('/api/generate')
    expect(init?.headers).not.toHaveProperty(BYOK_HEADER)
  })

  it('envia a chave própria no cabeçalho quando houver', async () => {
    const fetch = fakeFetch(200, { questions: quizQuestions })
    await requestGeneration(quizConfig, { fetch, apiKey: 'minha-chave-cccccccccccccccc' })
    expect(fetch.mock.calls[0]![1]?.headers).toHaveProperty(
      BYOK_HEADER,
      'minha-chave-cccccccccccccccc',
    )
  })

  it('traduz o erro do servidor em mensagem para a interface', async () => {
    const fetch = fakeFetch(429, { error: { code: 'rate_limited', retryable: true } })
    const result = await requestGeneration(quizConfig, { fetch, apiKey: null })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error.code).toBe('rate_limited')
    expect(result.error.retryable).toBe(true)
    expect(result.error.message).toMatch(/Muita gente/)
  })

  it('usa o texto da IA no pedido de ajuste da vaga', async () => {
    const body = {
      error: { code: 'needs_clarification', retryable: false, detail: 'Informe uma profissão.' },
    }
    const result = await requestGeneration(quizConfig, {
      fetch: fakeFetch(422, body),
      apiKey: null,
    })
    expect(!result.ok && result.error.message).toBe('Informe uma profissão.')
  })

  it.each([
    [
      'falha de rede',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
      'network',
    ],
    [
      'timeout',
      vi.fn(async () => {
        throw Object.assign(new Error('t'), { name: 'TimeoutError' })
      }),
      'timeout',
    ],
    ['resposta fora do contrato', fakeFetch(200, { questions: [{ id: 1 }] }), 'invalid_response'],
    ['corpo que não é JSON', fakeFetch(502, '<html>'), 'server'],
  ])('%s vira %s, sem lançar', async (_name, fetch, code) => {
    const result = await requestGeneration(quizConfig, {
      fetch: fetch as typeof globalThis.fetch,
      apiKey: null,
    })
    expect(!result.ok && result.error.code).toBe(code)
  })
})
