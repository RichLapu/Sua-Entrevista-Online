import { type Answer, type ObjectiveQuestion, type Session, isAnswered } from '@/lib/schemas'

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
