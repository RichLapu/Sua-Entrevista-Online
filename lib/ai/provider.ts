/**
 * Fronteira entre o app e o provedor de IA. Rotas e prompts dependem só desta interface;
 * trocar de modelo ou de provedor significa escrever outra implementação, sem tocar no resto.
 */

/** "fast" gera questões; "eval" avalia respostas abertas (pode ser um modelo mais capaz). */
export type ModelTier = 'fast' | 'eval'

export type Message = { role: 'user' | 'model'; text: string }

export type StructuredRequest = {
  tier: ModelTier
  /** Instruções do sistema. Nunca contém dados do usuário. */
  system: string
  /** Conversa. Dados do usuário só aqui, sempre delimitados. */
  messages: Message[]
  /** JSON Schema da saída esperada (subconjunto aceito pelo provedor). */
  jsonSchema: Record<string, unknown>
  maxOutputTokens: number
  temperature: number
  signal?: AbortSignal
}

export interface AIProvider {
  /**
   * Devolve o texto JSON bruto produzido pelo modelo. Quem chama valida com Zod.
   * Falhas viram `AIError` com um código do domínio (rate_limited, blocked, timeout...).
   */
  generateStructured(request: StructuredRequest): Promise<string>
}
