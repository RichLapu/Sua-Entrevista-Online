import 'server-only'
import {
  ApiError,
  BlockedReason,
  FinishReason,
  type GenerateContentParameters,
  type GenerateContentResponse,
  GoogleGenAI,
  HarmBlockThreshold,
  HarmCategory,
  type SafetySetting,
  type ThinkingConfig,
  ThinkingLevel,
} from '@google/genai'
import { AIError } from './errors'
import type { AIProvider, ModelTier, StructuredRequest } from './provider'

/** O mínimo do SDK que usamos. Permite testar com um cliente falso. */
export type GenAIClient = {
  models: { generateContent(params: GenerateContentParameters): Promise<GenerateContentResponse> }
}

export type GeminiProviderOptions = {
  apiKey: string
  models: Record<ModelTier, string>
  client?: GenAIClient
  /** Espera antes da nova tentativa em 429/503. Injetável para testes. */
  sleep?: (ms: number) => Promise<void>
}

/**
 * Entrevistas falam de saúde, segurança do trabalho, conflitos e temas jurídicos.
 * Bloqueamos só conteúdo com probabilidade ALTA de dano, para não barrar perguntas legítimas.
 */
export const SAFETY_SETTINGS: SafetySetting[] = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({ category, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH }))

const BLOCK_FINISH = new Set<FinishReason | undefined>([
  FinishReason.SAFETY,
  FinishReason.PROHIBITED_CONTENT,
  FinishReason.BLOCKLIST,
  FinishReason.SPII,
  FinishReason.RECITATION,
])

/** Maior espera aceita dentro da mesma requisição; acima disso devolvemos 429 ao cliente. */
const MAX_INLINE_RETRY_SECONDS = 4

export class GeminiProvider implements AIProvider {
  private readonly client: GenAIClient
  private readonly models: Record<ModelTier, string>
  private readonly sleep: (ms: number) => Promise<void>

  constructor({ apiKey, models, client, sleep }: GeminiProviderOptions) {
    this.client = client ?? new GoogleGenAI({ apiKey })
    this.models = models
    this.sleep = sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)))
  }

  async generateStructured(request: StructuredRequest): Promise<string> {
    const model = this.models[request.tier]
    const thinking = thinkingFor(model, request.tier)
    const params: GenerateContentParameters = {
      model,
      contents: request.messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
      config: {
        systemInstruction: request.system,
        responseMimeType: 'application/json',
        responseJsonSchema: request.jsonSchema,
        // Nos modelos com "thinking", os tokens de raciocínio contam no limite de saída.
        maxOutputTokens: request.maxOutputTokens + thinking.extraTokens,
        temperature: request.temperature,
        safetySettings: SAFETY_SETTINGS,
        ...(thinking.config && { thinkingConfig: thinking.config }),
        abortSignal: request.signal,
      },
    }

    let response: GenerateContentResponse
    try {
      response = await this.client.models.generateContent(params)
    } catch (error) {
      const mapped = mapError(error)
      const wait = retryDelaySeconds(mapped, error)
      if (wait === null || request.signal?.aborted) throw mapped
      await this.sleep(wait * 1000)
      try {
        response = await this.client.models.generateContent(params)
      } catch (secondError) {
        throw mapError(secondError)
      }
    }
    return extractText(response)
  }
}

/**
 * Configuração de raciocínio por família de modelo. O Gemini 2.5 usa orçamento de tokens;
 * o Gemini 3 usa níveis. Para geração (fast) queremos o mínimo; para avaliação, um pouco mais.
 */
export function thinkingFor(
  model: string,
  tier: ModelTier,
): { config?: ThinkingConfig; extraTokens: number } {
  if (/^gemini-2\.5-pro/.test(model)) return { config: { thinkingBudget: 512 }, extraTokens: 512 }
  if (/^gemini-2\.5/.test(model)) {
    const budget = tier === 'fast' ? 0 : 512
    return { config: { thinkingBudget: budget }, extraTokens: budget }
  }
  if (/^gemini-[3-9]/.test(model)) {
    return { config: { thinkingLevel: ThinkingLevel.LOW }, extraTokens: 2048 }
  }
  return { extraTokens: 0 }
}

export function extractText(response: GenerateContentResponse): string {
  if (
    response.promptFeedback?.blockReason &&
    response.promptFeedback.blockReason !== BlockedReason.BLOCKED_REASON_UNSPECIFIED
  ) {
    throw new AIError('blocked')
  }
  const finish = response.candidates?.[0]?.finishReason
  if (BLOCK_FINISH.has(finish)) throw new AIError('blocked')
  // Saída cortada no limite de tokens: o JSON estaria incompleto.
  if (finish === FinishReason.MAX_TOKENS) throw new AIError('invalid_response')

  const text = response.text?.trim()
  if (!text) throw new AIError('invalid_response')
  return text
}

export function mapError(error: unknown): AIError {
  if (error instanceof AIError) return error
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return new AIError('rate_limited', {
        retryAfterSeconds: parseRetryDelay(error.message),
        cause: error,
      })
    }
    if (error.status === 401 || error.status === 403)
      return new AIError('invalid_key', { cause: error })
    if (error.status === 400 && /api[_ ]key/i.test(error.message)) {
      return new AIError('invalid_key', { cause: error })
    }
    if (error.status === 404) return new AIError('misconfigured', { cause: error }) // modelo inexistente
    if (error.status === 504) return new AIError('timeout', { cause: error })
    if (error.status >= 500) return new AIError('server', { cause: error })
    return new AIError('invalid_response', { cause: error })
  }
  if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
    return new AIError('timeout', { cause: error })
  }
  return new AIError('network', { cause: error })
}

function parseRetryDelay(message: string): number | undefined {
  const match = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(message)
  return match ? Math.ceil(Number(match[1])) : undefined
}

/** Só repetimos 429 curtos e 503, uma vez. Erros de chave, conteúdo ou validação não. */
function retryDelaySeconds(mapped: AIError, original: unknown): number | null {
  if (mapped.code === 'rate_limited') {
    const wait = mapped.retryAfterSeconds ?? 2
    return wait <= MAX_INLINE_RETRY_SECONDS ? wait : null
  }
  if (mapped.code === 'server' && original instanceof ApiError && original.status === 503) {
    return 1.5 + Math.random()
  }
  return null
}
