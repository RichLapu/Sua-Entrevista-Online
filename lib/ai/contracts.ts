import { z } from 'zod'
import {
  ANSWER_TEXT_MAX,
  AppErrorCode,
  BehavioralQuestion,
  CodeQuestion,
  Evaluation,
  JobProfile,
  Language,
  Level,
  OpenQuestion,
  QuestionList,
  Role,
  SituationalQuestion,
  TestConfig,
  TestSetup,
} from '@/lib/schemas'

/** Contratos HTTP de /api/generate e /api/evaluate. Cliente e servidor usam os mesmos. */

/** Com anúncio, cargo e nível podem vir em branco: a IA os identifica e devolve em `profile`. */
export const GenerateRequest = z.object({ config: TestSetup })
export type GenerateRequest = z.infer<typeof GenerateRequest>

export const GenerateResponse = z.object({ questions: QuestionList, profile: JobProfile })
export type GenerateResponse = z.infer<typeof GenerateResponse>

const answerText = z.string().trim().min(1).max(ANSWER_TEXT_MAX)

export const EvaluateRequest = z.object({
  context: z.object({
    level: Level,
    role: Role,
    language: Language,
    /** Anúncio da vaga, quando houver: a correção e a resposta ideal seguem o que ele pede. */
    jobPosting: TestConfig.shape.jobPosting,
  }),
  /** Só questões abertas passam pela IA; as objetivas são corrigidas no navegador. */
  question: z.discriminatedUnion('type', [
    OpenQuestion,
    SituationalQuestion,
    BehavioralQuestion,
    CodeQuestion,
  ]),
  answer: answerText,
  /** Presente quando o que se avalia é a resposta ao aprofundamento. */
  followUp: z.object({ prompt: z.string().trim().min(1).max(600), answer: answerText }).optional(),
})
export type EvaluateRequest = z.infer<typeof EvaluateRequest>

export const EvaluateResponse = z.object({ evaluation: Evaluation })
export type EvaluateResponse = z.infer<typeof EvaluateResponse>

export const ApiErrorBody = z.object({
  error: z.object({
    code: AppErrorCode,
    retryable: z.boolean(),
    /** Texto curto vindo da IA, só em needs_clarification. */
    detail: z.string().max(300).optional(),
    retryAfterSeconds: z.number().int().positive().optional(),
  }),
})
export type ApiErrorBody = z.infer<typeof ApiErrorBody>

/** Cabeçalho da chave própria do usuário (BYOK). Repassado ao Gemini, nunca armazenado. */
export const BYOK_HEADER = 'x-gemini-api-key'
export const ApiKey = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{20,128}$/)
