import {
  type Answer,
  type AppError,
  type Evaluation,
  type ItemState,
  type PendingEvaluation,
  type Question,
  type Session,
  SESSION_SCHEMA_VERSION,
  type TestConfig,
  isAnswered,
} from '@/lib/schemas'

/**
 * Máquina de estados da sessão de teste.
 *
 *   generating ──ok──▶ in_progress ◀──ok/erro── evaluating
 *       │                 │  ▲                     ▲
 *     falha               │  └──── submit ─────────┘
 *       ▼                 ▼
 *     error ──retry──▶ generating        in_progress ──finish──▶ completed
 *
 * "Configurando" acontece antes de existir sessão (formulário de setup).
 * O reducer é puro: recebe `now` nos eventos e nunca lê o relógio nem o storage.
 * Uma transição inválida devolve o MESMO objeto, o que permite detectá-la por identidade.
 */
export type SessionEvent =
  | { type: 'GENERATION_SUCCEEDED'; questions: Question[]; now: string }
  | { type: 'GENERATION_FAILED'; error: AppError; now: string }
  | { type: 'RETRY_GENERATION'; now: string }
  | { type: 'ANSWER'; questionId: string; answer: Answer; now: string }
  | { type: 'ANSWER_FOLLOW_UP'; questionId: string; answer: Answer; now: string }
  | { type: 'GO_TO'; index: number; now: string }
  | { type: 'SKIP'; questionId: string; now: string }
  | {
      type: 'SUBMIT_FOR_EVALUATION'
      questionId: string
      target: PendingEvaluation['target']
      now: string
    }
  | { type: 'EVALUATION_SUCCEEDED'; evaluation: Evaluation; now: string }
  | { type: 'EVALUATION_FAILED'; error: AppError; now: string }
  | { type: 'FINISH'; now: string }

export function createSession(config: TestConfig, id: string, now: string): Session {
  return {
    schemaVersion: SESSION_SCHEMA_VERSION,
    id,
    createdAt: now,
    updatedAt: now,
    config,
    status: 'generating',
    questions: [],
    items: {},
    currentIndex: 0,
  }
}

export function transition(session: Session, event: SessionEvent): Session {
  const next = reduce(session, event)
  return next === session ? session : { ...next, updatedAt: event.now }
}

function reduce(s: Session, e: SessionEvent): Session {
  switch (e.type) {
    case 'GENERATION_SUCCEEDED': {
      if (s.status !== 'generating' || e.questions.length === 0) return s
      const items: Record<string, ItemState> = {}
      for (const q of e.questions) items[q.id] = { skipped: false }
      return {
        ...s,
        status: 'in_progress',
        questions: e.questions,
        items,
        currentIndex: 0,
        startedAt: e.now,
        error: undefined,
      }
    }

    case 'GENERATION_FAILED':
      if (s.status !== 'generating') return s
      return { ...s, status: 'error', error: e.error }

    case 'RETRY_GENERATION':
      if (s.status !== 'error' || s.questions.length > 0) return s
      return { ...s, status: 'generating', error: undefined }

    case 'ANSWER': {
      if (s.status !== 'in_progress') return s
      const item = s.items[e.questionId]
      // Resposta já avaliada fica congelada: a avaliação se refere a ela.
      if (!item || item.evaluation) return s
      return withItem(s, e.questionId, {
        ...item,
        answer: e.answer,
        skipped: false,
        evaluationError: undefined,
      })
    }

    case 'ANSWER_FOLLOW_UP': {
      if (s.status !== 'in_progress') return s
      const item = s.items[e.questionId]
      if (!item?.followUp || item.followUp.evaluation) return s
      return withItem(s, e.questionId, {
        ...item,
        followUp: { ...item.followUp, answer: e.answer, evaluationError: undefined },
      })
    }

    case 'GO_TO':
      if (s.status !== 'in_progress') return s
      if (!Number.isInteger(e.index) || e.index < 0 || e.index >= s.questions.length) return s
      return { ...s, currentIndex: e.index }

    case 'SKIP': {
      if (s.status !== 'in_progress') return s
      const item = s.items[e.questionId]
      if (!item || item.evaluation) return s
      const index = s.questions.findIndex((q) => q.id === e.questionId)
      return {
        ...withItem(s, e.questionId, { ...item, skipped: true }),
        currentIndex: Math.min(index + 1, s.questions.length - 1),
      }
    }

    case 'SUBMIT_FOR_EVALUATION': {
      if (s.status !== 'in_progress' || s.config.mode !== 'interview') return s
      const item = s.items[e.questionId]
      if (!item) return s
      if (e.target === 'answer' && (!isAnswered(item.answer) || item.evaluation)) return s
      if (
        e.target === 'followUp' &&
        (!item.followUp || !isAnswered(item.followUp.answer) || item.followUp.evaluation)
      ) {
        return s
      }
      return {
        ...withItem(s, e.questionId, { ...item, submittedAt: item.submittedAt ?? e.now }),
        status: 'evaluating',
        pending: { questionId: e.questionId, target: e.target },
      }
    }

    case 'EVALUATION_SUCCEEDED': {
      if (s.status !== 'evaluating' || !s.pending) return s
      const { questionId, target } = s.pending
      const item = s.items[questionId]
      if (!item) return s
      const updated: ItemState =
        target === 'answer'
          ? {
              ...item,
              evaluation: e.evaluation,
              evaluationError: undefined,
              followUp: e.evaluation.followUpQuestion
                ? { prompt: e.evaluation.followUpQuestion }
                : undefined,
            }
          : {
              ...item,
              // Um único nível de aprofundamento: ignoramos follow-up do follow-up.
              followUp: item.followUp && {
                ...item.followUp,
                evaluation: e.evaluation,
                evaluationError: undefined,
              },
            }
      return { ...withItem(s, questionId, updated), status: 'in_progress', pending: undefined }
    }

    case 'EVALUATION_FAILED': {
      if (s.status !== 'evaluating' || !s.pending) return s
      const { questionId, target } = s.pending
      const item = s.items[questionId]
      if (!item) return s
      // A resposta continua lá; só registramos o erro para oferecer "Tentar de novo".
      const updated: ItemState =
        target === 'answer'
          ? { ...item, evaluationError: e.error }
          : { ...item, followUp: item.followUp && { ...item.followUp, evaluationError: e.error } }
      return { ...withItem(s, questionId, updated), status: 'in_progress', pending: undefined }
    }

    case 'FINISH':
      if (s.status !== 'in_progress' || !canFinish(s)) return s
      return { ...s, status: 'completed', completedAt: e.now }
  }
}

/**
 * No Quiz, pode terminar a qualquer momento (o que ficou em branco conta como erro).
 * Na Entrevista, toda resposta enviada precisa estar avaliada antes de fechar,
 * para o resultado não mostrar respostas sem feedback.
 */
export function canFinish(s: Session): boolean {
  if (s.status !== 'in_progress') return false
  if (s.config.mode === 'quiz') return true
  return s.questions.every((q) => {
    const item = s.items[q.id]
    if (!item || !isAnswered(item.answer)) return true
    if (!item.evaluation) return false
    const f = item.followUp
    return !f || !isAnswered(f.answer) || Boolean(f.evaluation)
  })
}

/**
 * Ao recarregar a página, uma requisição que estava em voo se perdeu.
 * Voltamos para um estado estável sem perder nada do que foi digitado.
 */
export function rehydrate(s: Session, now: string): Session {
  if (s.status === 'generating') {
    return {
      ...s,
      status: 'error',
      updatedAt: now,
      error: {
        code: 'interrupted',
        message: 'A geração foi interrompida. Tente de novo.',
        retryable: true,
      },
    }
  }
  if (s.status === 'evaluating') {
    return { ...s, status: 'in_progress', pending: undefined, updatedAt: now }
  }
  return s
}

function withItem(s: Session, questionId: string, item: ItemState): Session {
  return { ...s, items: { ...s.items, [questionId]: item } }
}
