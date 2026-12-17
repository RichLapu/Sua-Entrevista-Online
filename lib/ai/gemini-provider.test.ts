import {
  ApiError,
  BlockedReason,
  FinishReason,
  type GenerateContentParameters,
  type GenerateContentResponse,
  HarmBlockThreshold,
} from '@google/genai'
import { describe, expect, it, vi } from 'vitest'
import { GeminiProvider, type GenAIClient, thinkingFor } from './gemini-provider'
import type { StructuredRequest } from './provider'

const request: StructuredRequest = {
  tier: 'fast',
  system: 'instruções',
  messages: [{ role: 'user', text: 'pedido' }],
  jsonSchema: { type: 'object', properties: {} },
  maxOutputTokens: 1000,
  temperature: 0.5,
}

const models = { fast: 'gemini-2.5-flash-lite', eval: 'gemini-2.5-flash' }

function response(
  partial: Partial<GenerateContentResponse> & { text?: string },
): GenerateContentResponse {
  return {
    candidates: [{ finishReason: FinishReason.STOP }],
    ...partial,
  } as GenerateContentResponse
}

function fakeClient(...results: (GenerateContentResponse | Error)[]) {
  const generateContent = vi.fn(async (_params: GenerateContentParameters) => {
    const next = results.shift()
    if (!next) throw new Error('sem resposta')
    if (next instanceof Error) throw next
    return next
  })
  const client: GenAIClient = { models: { generateContent } }
  return { client, generateContent }
}

const provider = (client: GenAIClient) =>
  new GeminiProvider({ apiKey: 'k', models, client, sleep: async () => {} })

describe('GeminiProvider', () => {
  it('envia JSON estruturado, safety settings e o modelo do tier', async () => {
    const { client, generateContent } = fakeClient(response({ text: '{"a":1}' }))
    expect(await provider(client).generateStructured(request)).toBe('{"a":1}')

    const params = generateContent.mock.calls[0]![0]
    expect(params.model).toBe('gemini-2.5-flash-lite')
    expect(params.config?.responseMimeType).toBe('application/json')
    expect(params.config?.responseJsonSchema).toEqual(request.jsonSchema)
    expect(params.config?.systemInstruction).toBe('instruções')
    expect(params.config?.thinkingConfig).toEqual({ thinkingBudget: 0 })
    expect(params.config?.maxOutputTokens).toBe(1000)
    expect(
      params.config?.safetySettings?.every(
        (s) => s.threshold === HarmBlockThreshold.BLOCK_ONLY_HIGH,
      ),
    ).toBe(true)
    expect(params.contents).toEqual([{ role: 'user', parts: [{ text: 'pedido' }] }])
  })

  it('soma o orçamento de raciocínio ao limite de saída no tier de avaliação', async () => {
    const { client, generateContent } = fakeClient(response({ text: '{}' }))
    await provider(client).generateStructured({ ...request, tier: 'eval' })
    const params = generateContent.mock.calls[0]![0]
    expect(params.model).toBe('gemini-2.5-flash')
    expect(params.config?.maxOutputTokens).toBe(1512)
  })

  it('tenta de novo uma vez em 429 com espera curta', async () => {
    const limited = new ApiError({ message: '{"retryDelay": "2s"}', status: 429 })
    const { client, generateContent } = fakeClient(limited, response({ text: '{}' }))
    expect(await provider(client).generateStructured(request)).toBe('{}')
    expect(generateContent).toHaveBeenCalledTimes(2)
  })

  it('devolve rate_limited com o tempo de espera quando a espera é longa', async () => {
    const limited = new ApiError({ message: '{"retryDelay": "37s"}', status: 429 })
    const { client, generateContent } = fakeClient(limited)
    await expect(provider(client).generateStructured(request)).rejects.toMatchObject({
      code: 'rate_limited',
      retryAfterSeconds: 37,
    })
    expect(generateContent).toHaveBeenCalledTimes(1)
  })

  it.each([
    [new ApiError({ message: 'API key not valid', status: 400 }), 'invalid_key'],
    [new ApiError({ message: 'forbidden', status: 403 }), 'invalid_key'],
    [new ApiError({ message: 'model not found', status: 404 }), 'misconfigured'],
    [new ApiError({ message: 'boom', status: 500 }), 'server'],
    [Object.assign(new Error('aborted'), { name: 'TimeoutError' }), 'timeout'],
    [new TypeError('fetch failed'), 'network'],
  ])('mapeia %s para %s', async (error, code) => {
    const { client } = fakeClient(error)
    await expect(provider(client).generateStructured(request)).rejects.toMatchObject({ code })
  })

  it.each([
    [
      'prompt bloqueado',
      response({ promptFeedback: { blockReason: BlockedReason.SAFETY } }),
      'blocked',
    ],
    [
      'resposta bloqueada',
      response({ candidates: [{ finishReason: FinishReason.SAFETY }] }),
      'blocked',
    ],
    [
      'saída cortada',
      response({ text: '{"a":', candidates: [{ finishReason: FinishReason.MAX_TOKENS }] }),
      'invalid_response',
    ],
    ['resposta vazia', response({ text: '  ' }), 'invalid_response'],
  ])('%s vira %s', async (_name, res, code) => {
    const { client } = fakeClient(res)
    await expect(provider(client).generateStructured(request)).rejects.toMatchObject({ code })
  })
})

describe('thinkingFor', () => {
  it('usa orçamento no 2.5 e nível no 3+', () => {
    expect(thinkingFor('gemini-2.5-flash-lite', 'fast')).toEqual({
      config: { thinkingBudget: 0 },
      extraTokens: 0,
    })
    expect(thinkingFor('gemini-2.5-pro', 'fast').config).toEqual({ thinkingBudget: 512 })
    expect(thinkingFor('gemini-3-flash-preview', 'eval').config).toEqual({ thinkingLevel: 'LOW' })
    expect(thinkingFor('outro-modelo', 'eval')).toEqual({ extraTokens: 0 })
  })
})
