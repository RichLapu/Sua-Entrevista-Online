import type { EvaluateRequest } from '@/lib/ai/contracts'
import {
  type Answer,
  type ObjectiveQuestion,
  type Session,
  isAnswered,
  isObjective,
} from '@/lib/schemas'

/** Correção objetiva, feita no navegador. null = sem resposta. */
export function gradeObjective(q: ObjectiveQuestion, answer: Answer | undefined): boolean | null {
  if (!answer) return null
  if (q.type === 'multiple_choice')
    return answer.kind === 'choice' && answer.optionId === q.correctOptionId
  return answer.kind === 'boolean' && answer.value === q.correctAnswer
}

export function progress(s: Session): { answered: number; total: number } {
  const answered = s.questions.filter((q) => isAnswered(s.items[q.id]?.answer)).length
  return { answered, total: s.questions.length }
}

export function currentQuestion(s: Session) {
  return s.questions[s.currentIndex]
}

/**
 * Monta o pedido de /api/evaluate para a avaliação pendente. null se a sessão estiver
 * inconsistente (ex.: questão objetiva ou resposta em branco), o que a UI trata como erro.
 */
export function evaluationInput(s: Session): EvaluateRequest | null {
  if (!s.pending) return null
  const question = s.questions.find((q) => q.id === s.pending?.questionId)
  const item = s.pending && s.items[s.pending.questionId]
  if (!question || !item || isObjective(question)) return null
  if (item.answer?.kind !== 'text' || !isAnswered(item.answer)) return null

  const { role, level, language, jobPosting } = s.config
  // Cargo e nível existem depois da geração; sem eles a sessão está inconsistente.
  if (!role || !level) return null
  const context = { level, role, language, ...(jobPosting && { jobPosting }) }
  if (s.pending.target === 'answer') return { context, question, answer: item.answer.text }

  const f = item.followUp
  if (!f || f.answer?.kind !== 'text' || !isAnswered(f.answer)) return null
  return {
    context,
    question,
    answer: item.answer.text,
    followUp: { prompt: f.prompt, answer: f.answer.text },
  }
}
