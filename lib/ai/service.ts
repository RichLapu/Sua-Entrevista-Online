import type { ZodType } from 'zod'
import {
  Evaluation,
  JobProfile,
  type Question,
  QuestionList,
  type QuestionType,
  STAR_PARTS,
  type TestConfig,
  type TestSetup,
} from '@/lib/schemas'
import type { EvaluateRequest } from './contracts'
import { AIError } from './errors'
import { toProviderSchema } from './json-schema'
import { decodeEntitiesDeep } from './entities'
import { RawEvaluation, RawGeneration, type RawQuestion } from './output-schemas'
import { EVALUATE_MAX_TOKENS, EVALUATE_SYSTEM, buildEvaluatePrompt } from './prompts/evaluate'
import { GENERATE_SYSTEM, buildGeneratePrompt, generateMaxTokens } from './prompts/generate'
import type { AIProvider, Message, StructuredRequest } from './provider'

/** Uma tentativa normal e, se a saída não passar na validação, uma de reparo. */
export const MAX_ATTEMPTS = 2

type Step<T> = { ok: true; value: T } | { ok: false; issue: string }

const GENERATION_SCHEMA = toProviderSchema(RawGeneration)
const EVALUATION_SCHEMA = toProviderSchema(RawEvaluation)

/**
 * Pede JSON ao provedor e valida em duas camadas: o schema Zod da saída bruta e uma
 * checagem de domínio (`refine`). Se falhar, devolve o erro ao modelo e pede a correção.
 */
export async function requestStructured<Raw, Out>(
  provider: AIProvider,
  request: Omit<StructuredRequest, 'messages' | 'jsonSchema'> & {
    prompt: string
    jsonSchema: Record<string, unknown>
  },
  schema: ZodType<Raw>,
  refine: (raw: Raw) => Step<Out>,
): Promise<Out> {
  const { prompt, ...rest } = request
  const messages: Message[] = [{ role: 'user', text: prompt }]

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const text = await provider.generateStructured({ ...rest, messages })
    const step = validate(text, schema, refine)
    if (step.ok) return step.value
    if (attempt < MAX_ATTEMPTS) {
      messages.push(
        { role: 'model', text: text.slice(0, 20_000) },
        {
          role: 'user',
          text: `Sua resposta anterior não passou na validação: ${step.issue}\nDevolva o JSON completo e corrigido, no mesmo formato, sem comentários.`,
        },
      )
    }
  }
  throw new AIError('invalid_response')
}

function validate<Raw, Out>(
  text: string,
  schema: ZodType<Raw>,
  refine: (raw: Raw) => Step<Out>,
): Step<Out> {
  let json: unknown
  try {
    json = decodeEntitiesDeep(JSON.parse(text))
  } catch {
    return { ok: false, issue: 'o texto não é um JSON válido.' }
  }
  const parsed = schema.safeParse(json)
  if (!parsed.success) {
    const issues = parsed.error.issues
      .slice(0, 8)
      .map((i) => `${i.path.join('.') || '(raiz)'}: ${i.message}`)
    return { ok: false, issue: issues.join('; ') }
  }
  return refine(parsed.data)
}

// ---------------------------------------------------------------------------
// Geração

export type GenerateResult =
  | { status: 'ok'; questions: Question[]; profile: JobProfile }
  | { status: 'needs_clarification'; reason: string }

export async function generateTest(
  provider: AIProvider,
  config: TestSetup,
  signal?: AbortSignal,
): Promise<GenerateResult> {
  return requestStructured(
    provider,
    {
      tier: 'fast',
      system: GENERATE_SYSTEM,
      prompt: buildGeneratePrompt(config),
      jsonSchema: GENERATION_SCHEMA,
      maxOutputTokens: generateMaxTokens(config),
      temperature: 0.9,
      signal,
    },
    RawGeneration,
    (raw): Step<GenerateResult> => {
      if (raw.status === 'needs_clarification') {
        const reason =
          raw.clarification?.trim().slice(0, 300) || 'Revise o nome da vaga e tente de novo.'
        return { ok: true, value: { status: 'needs_clarification', reason } }
      }
      const profile = resolveProfile(config, raw)
      if (!profile.ok) return profile
      const questions = toQuestions(raw.questions, config)
      return questions.ok
        ? { ok: true, value: { status: 'ok', questions: questions.value, profile: profile.value } }
        : questions
    },
  )
}

/**
 * Cargo e nível do teste. O que a pessoa informou sempre vale; o que faltou vem da IA,
 * que os leu no anúncio. Sem eles a saída volta para correção.
 */
export function resolveProfile(
  config: TestSetup,
  raw: Pick<RawGeneration, 'role' | 'level'>,
): Step<JobProfile> {
  const parsed = JobProfile.safeParse({
    // Título em uma linha: quebras viram espaço e o excesso é cortado.
    role: config.role ?? raw.role?.replace(/\s+/g, ' ').trim().slice(0, 120),
    level: config.level ?? raw.level,
  })
  if (parsed.success) return { ok: true, value: parsed.data }
  return {
    ok: false,
    issue: 'preencha "role" com o título da vaga e "level" com o nível, identificados no anúncio.',
  }
}

const OPTION_IDS = ['a', 'b', 'c', 'd', 'e', 'f']

/**
 * Converte a saída achatada no `Question` do domínio. Os ids são atribuídos aqui:
 * não confiamos em ids vindos do modelo.
 */
export function toQuestions(
  raw: RawQuestion[],
  config: Pick<TestConfig, 'questionCount' | 'questionTypes'>,
): Step<Question[]> {
  if (raw.length < config.questionCount) {
    return {
      ok: false,
      issue: `foram geradas ${raw.length} questões; são necessárias exatamente ${config.questionCount}.`,
    }
  }
  // Questões de código viram abertas quando a vaga não é de programação (regra do prompt).
  const allowed = new Set<QuestionType>(config.questionTypes)
  if (allowed.has('code')) allowed.add('open')

  const issues: string[] = []
  const questions = raw.slice(0, config.questionCount).map((q, i): unknown => {
    const base = { id: `q${i + 1}`, competency: q.competency.trim(), prompt: q.prompt.trim() }
    if (!allowed.has(q.type)) issues.push(`questions.${i}.type: "${q.type}" não foi pedido.`)

    switch (q.type) {
      case 'multiple_choice': {
        const index = q.correctOptionIndex
        if (index === null || index >= q.options.length) {
          issues.push(`questions.${i}.correctOptionIndex: deve apontar para uma das alternativas.`)
        }
        return {
          ...base,
          type: q.type,
          options: q.options.map((text, j) => ({ id: OPTION_IDS[j], text: text.trim() })),
          correctOptionId: OPTION_IDS[index ?? 0],
          explanation: q.explanation ?? '',
        }
      }
      case 'true_false':
        return {
          ...base,
          type: q.type,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation ?? '',
        }
      case 'code':
        return {
          ...base,
          type: q.type,
          code: q.code ?? '',
          codeLanguage: q.codeLanguage ?? '',
          expectedPoints: q.expectedPoints,
        }
      default:
        return { ...base, type: q.type, expectedPoints: q.expectedPoints }
    }
  })

  const parsed = QuestionList.safeParse(questions)
  if (!parsed.success) {
    issues.push(
      ...parsed.error.issues.slice(0, 8).map((i) => `questions.${i.path.join('.')}: ${i.message}`),
    )
  }
  if (issues.length > 0 || !parsed.success)
    return { ok: false, issue: issues.slice(0, 10).join('; ') }
  return { ok: true, value: parsed.data }
}

// ---------------------------------------------------------------------------
// Avaliação

/** Uma entrada por parte do STAR, na ordem certa; partes repetidas ficam com a primeira. */
export function normalizeStar(items: RawEvaluation['star']): RawEvaluation['star'] {
  return STAR_PARTS.flatMap((part) => {
    const found = items.find((i) => i.part === part)
    return found ? [found] : []
  })
}

export async function evaluateAnswer(
  provider: AIProvider,
  input: EvaluateRequest,
  signal?: AbortSignal,
): Promise<Evaluation> {
  return requestStructured(
    provider,
    {
      tier: 'eval',
      system: EVALUATE_SYSTEM,
      prompt: buildEvaluatePrompt(input),
      jsonSchema: EVALUATION_SCHEMA,
      maxOutputTokens: EVALUATE_MAX_TOKENS,
      temperature: 0.2,
      signal,
    },
    RawEvaluation,
    (raw): Step<Evaluation> => {
      const parsed = Evaluation.safeParse({
        ...raw,
        // Um único nível de aprofundamento.
        followUpQuestion: input.followUp ? null : raw.followUpQuestion?.trim() || null,
        star: normalizeStar(
          input.question.type === 'behavioral' && !input.followUp ? raw.star : [],
        ),
      })
      if (!parsed.success) {
        return {
          ok: false,
          issue: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        }
      }
      return { ok: true, value: parsed.data }
    },
  )
}
