import { z } from 'zod'
import { Answer } from './answer'
import { TestSetup } from './config'
import { Evaluation } from './evaluation'
import { Question } from './question'

/** Versão do formato salvo no navegador. Suba ao mudar o schema e adicione uma migração. */
export const SESSION_SCHEMA_VERSION = 1

export const ERROR_CODES = [
  'network',
  'timeout',
  'rate_limited',
  'invalid_response',
  'blocked',
  'needs_clarification',
  'interrupted',
  'invalid_key',
  'misconfigured',
  'bad_request',
  'server',
] as const
// Novos códigos podem ser adicionados sem migração: dados antigos continuam válidos.
export const AppErrorCode = z.enum(ERROR_CODES)
export type AppErrorCode = z.infer<typeof AppErrorCode>

export const AppError = z.object({
  code: AppErrorCode,
  /** Mensagem já pronta para a interface. */
  message: z.string().max(500),
  retryable: z.boolean(),
})
export type AppError = z.infer<typeof AppError>

export const FollowUp = z.object({
  prompt: z.string().min(1).max(600),
  answer: Answer.optional(),
  evaluation: Evaluation.optional(),
  evaluationError: AppError.optional(),
})
export type FollowUp = z.infer<typeof FollowUp>

/** Estado de cada questão dentro da sessão. */
export const ItemState = z.object({
  answer: Answer.optional(),
  skipped: z.boolean().default(false),
  /** Momento em que a resposta foi enviada para avaliação (modo Entrevista). */
  submittedAt: z.iso.datetime().optional(),
  evaluation: Evaluation.optional(),
  evaluationError: AppError.optional(),
  followUp: FollowUp.optional(),
})
export type ItemState = z.infer<typeof ItemState>

export const SESSION_STATUSES = [
  'generating',
  'in_progress',
  'evaluating',
  'completed',
  'error',
] as const
export const SessionStatus = z.enum(SESSION_STATUSES)
export type SessionStatus = z.infer<typeof SessionStatus>

/** Qual avaliação está em andamento: a da resposta principal ou a do follow-up. */
export const PendingEvaluation = z.object({
  questionId: z.string(),
  target: z.enum(['answer', 'followUp']),
})
export type PendingEvaluation = z.infer<typeof PendingEvaluation>

export const Session = z.object({
  schemaVersion: z.literal(SESSION_SCHEMA_VERSION),
  id: z.string().min(1).max(64),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  /** Cargo e nível podem faltar só até a geração, que os identifica no anúncio. */
  config: TestSetup,
  status: SessionStatus,
  questions: z.array(Question).max(15),
  items: z.record(z.string(), ItemState),
  currentIndex: z.number().int().min(0),
  startedAt: z.iso.datetime().optional(),
  completedAt: z.iso.datetime().optional(),
  pending: PendingEvaluation.optional(),
  error: AppError.optional(),
})
export type Session = z.infer<typeof Session>
