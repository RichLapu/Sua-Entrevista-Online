import type { AIProvider, StructuredRequest } from '@/lib/ai/provider'
import type { RawGeneration, RawQuestion } from '@/lib/ai/output-schemas'

/** Provedor falso: devolve as respostas da fila, na ordem. Um Error na fila é lançado. */
export class FakeProvider implements AIProvider {
  readonly calls: StructuredRequest[] = []
  constructor(private readonly queue: (string | Error)[]) {}

  async generateStructured(request: StructuredRequest): Promise<string> {
    this.calls.push(structuredClone({ ...request, signal: undefined }))
    const next = this.queue.shift()
    if (next === undefined) throw new Error('FakeProvider: fila vazia')
    if (next instanceof Error) throw next
    return next
  }
}

export function rawMultipleChoice(overrides: Partial<RawQuestion> = {}): RawQuestion {
  return {
    type: 'multiple_choice',
    competency: 'Conciliação bancária',
    prompt: 'Qual documento é a base da conciliação bancária?',
    options: ['Extrato bancário', 'Balanço patrimonial', 'DRE'],
    correctOptionIndex: 0,
    correctAnswer: null,
    explanation: 'A conciliação confronta o razão com o extrato.',
    expectedPoints: [],
    code: null,
    codeLanguage: null,
    ...overrides,
  }
}

export function rawTrueFalse(overrides: Partial<RawQuestion> = {}): RawQuestion {
  return {
    ...rawMultipleChoice(),
    type: 'true_false',
    competency: 'Regime de competência',
    prompt: 'A receita é reconhecida quando o dinheiro entra no caixa.',
    options: [],
    correctOptionIndex: null,
    correctAnswer: false,
    explanation: 'Ela é reconhecida pelo fato gerador.',
    ...overrides,
  }
}

export function rawOpen(overrides: Partial<RawQuestion> = {}): RawQuestion {
  return {
    ...rawMultipleChoice(),
    type: 'situational',
    competency: 'Priorização',
    prompt: 'Dois pacientes chamam ao mesmo tempo. O que você faz?',
    options: [],
    correctOptionIndex: null,
    explanation: null,
    expectedPoints: ['Avaliar gravidade', 'Comunicar a equipe'],
    ...overrides,
  }
}

export function rawGeneration(
  questions: RawQuestion[],
  overrides: Partial<RawGeneration> = {},
): string {
  return JSON.stringify({
    status: 'ok',
    clarification: null,
    role: null,
    level: null,
    questions,
    ...overrides,
  })
}

export const rawEvaluation = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    rubric: { correctness: 4, depth: 3, clarity: 4, examples: 2, levelFit: 4 },
    score: 6.84,
    summary: 'Correta, mas genérica.',
    strengths: ['Prioriza pela gravidade'],
    improvements: ['Citar um protocolo de classificação de risco'],
    referenceAnswer: 'Avalio rapidamente os dois chamados...',
    star: [],
    studyTopics: ['Classificação de risco'],
    followUpQuestion: 'Qual protocolo você usaria?',
    ...overrides,
  })
