import {
  type Evaluation,
  type ItemState,
  type Question,
  type Session,
  isAnswered,
  isObjective,
} from '@/lib/schemas'
import { gradeObjective } from './selectors'

/** Abaixo disto, uma resposta aberta entra em "refazer as fracas". */
export const WEAK_SCORE = 6

export type QuestionResult = {
  question: Question
  item: ItemState
  answered: boolean
  /** Nota de 0 a 10 desta questão. null = sem resposta. */
  score: number | null
  /** Só no quiz. */
  correct: boolean | null
  evaluation?: Evaluation
  weak: boolean
}

export type CompetencyResult = { name: string; score: number; count: number }

export type SessionResults = {
  /** Nota geral de 0 a 10. Questões sem resposta contam como 0. */
  score: number
  answered: number
  total: number
  questions: QuestionResult[]
  competencies: CompetencyResult[]
  best: QuestionResult[]
  studyTopics: string[]
  weakQuestionIds: string[]
}

const round1 = (n: number) => Math.round(n * 10) / 10

export function questionResult(q: Question, item: ItemState = { skipped: false }): QuestionResult {
  const answered = isAnswered(item.answer)
  if (isObjective(q)) {
    const correct = answered ? gradeObjective(q, item.answer) : null
    return {
      question: q,
      item,
      answered,
      correct,
      score: correct === null ? null : correct ? 10 : 0,
      weak: correct !== true,
    }
  }
  // Na entrevista vale a nota da resposta principal; o aprofundamento aparece à parte.
  const score = item.evaluation?.score ?? null
  return {
    question: q,
    item,
    answered,
    correct: null,
    score,
    evaluation: item.evaluation,
    weak: score === null || score < WEAK_SCORE,
  }
}

export function computeResults(s: Session): SessionResults {
  const questions = s.questions.map((q) => questionResult(q, s.items[q.id]))
  const total = questions.length
  const score =
    total === 0 ? 0 : round1(questions.reduce((sum, r) => sum + (r.score ?? 0), 0) / total)

  const byCompetency = new Map<string, number[]>()
  for (const r of questions) {
    const key = r.question.competency
    byCompetency.set(key, [...(byCompetency.get(key) ?? []), r.score ?? 0])
  }
  const competencies = [...byCompetency].map(([name, scores]) => ({
    name,
    score: round1(scores.reduce((a, b) => a + b, 0) / scores.length),
    count: scores.length,
  }))

  const best = questions
    .filter((r) => r.evaluation && r.evaluation.score >= 7)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, 2)

  const topics = new Set<string>()
  for (const r of questions) {
    if (!r.weak) continue
    const fromAi = r.evaluation?.studyTopics ?? []
    if (fromAi.length > 0) fromAi.forEach((t) => topics.add(t))
    else topics.add(r.question.competency)
  }

  return {
    score,
    answered: questions.filter((r) => r.answered).length,
    total,
    questions,
    competencies,
    best,
    studyTopics: [...topics].slice(0, 8),
    weakQuestionIds: questions.filter((r) => r.weak).map((r) => r.question.id),
  }
}

/** Nota para o histórico: só faz sentido em sessão concluída. */
export function sessionScore(s: Session): number | null {
  return s.status === 'completed' ? computeResults(s).score : null
}
