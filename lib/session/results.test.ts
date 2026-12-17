import { describe, expect, it } from 'vitest'
import type { Session } from '@/lib/schemas'
import {
  NOW,
  evaluation,
  interviewConfig,
  interviewQuestions,
  later,
  quizConfig,
  quizQuestions,
} from '@/lib/test/fixtures'
import { createRetrySession, createSession, transition } from './machine'
import { computeResults, sessionScore } from './results'

function quiz(): Session {
  return transition(createSession(quizConfig, 's', NOW), {
    type: 'GENERATION_SUCCEEDED',
    questions: quizQuestions,
    now: NOW,
  })
}

describe('resultado do quiz', () => {
  it('nota proporcional aos acertos; em branco conta como erro', () => {
    let s = quiz()
    s = transition(s, {
      type: 'ANSWER',
      questionId: 'q1',
      answer: { kind: 'choice', optionId: 'a' },
      now: NOW,
    })
    s = transition(s, { type: 'FINISH', now: later(1) })
    const r = computeResults(s)
    expect(r.score).toBe(5)
    expect(r.answered).toBe(1)
    expect(r.weakQuestionIds).toEqual(['q2'])
    expect(r.studyTopics).toEqual(['Regime de competência'])
    expect(sessionScore(s)).toBe(5)
  })

  it('sessão não concluída não tem nota no histórico', () => {
    expect(sessionScore(quiz())).toBeNull()
  })
})

describe('resultado da entrevista', () => {
  it('média das avaliações, melhores respostas e temas de estudo das fracas', () => {
    let s = transition(createSession(interviewConfig, 's', NOW), {
      type: 'GENERATION_SUCCEEDED',
      questions: interviewQuestions,
      now: NOW,
    })
    const evaluate = (questionId: string, score: number, studyTopics: string[]) => {
      s = transition(s, {
        type: 'ANSWER',
        questionId,
        answer: { kind: 'text', text: 'resposta' },
        now: NOW,
      })
      s = transition(s, { type: 'SUBMIT_FOR_EVALUATION', questionId, target: 'answer', now: NOW })
      s = transition(s, {
        type: 'EVALUATION_SUCCEEDED',
        evaluation: evaluation({ score, studyTopics }),
        now: NOW,
      })
    }
    evaluate('i1', 9, ['Triagem'])
    evaluate('i2', 4, ['Comunicação de más notícias'])

    const r = computeResults(s)
    expect(r.score).toBe(6.5)
    expect(r.best.map((b) => b.question.id)).toEqual(['i1'])
    expect(r.studyTopics).toEqual(['Comunicação de más notícias'])
    expect(r.weakQuestionIds).toEqual(['i2'])
    expect(r.competencies).toEqual([
      { name: 'Priorização', score: 9, count: 1 },
      { name: 'Comunicação', score: 4, count: 1 },
    ])
  })
})

describe('refazer as fracas', () => {
  it('cria sessão em andamento só com as questões escolhidas, sem respostas', () => {
    let s = quiz()
    s = transition(s, {
      type: 'ANSWER',
      questionId: 'q2',
      answer: { kind: 'boolean', value: true },
      now: NOW,
    })
    const retry = createRetrySession(s, ['q2'], 'novo', later(5))!
    expect(retry.status).toBe('in_progress')
    expect(retry.questions.map((q) => q.id)).toEqual(['q2'])
    expect(retry.items.q2?.answer).toBeUndefined()
    expect(retry.id).toBe('novo')
  })

  it('sem questões, não cria nada', () => {
    expect(createRetrySession(quiz(), [], 'x', NOW)).toBeNull()
  })
})

describe('correção imediata do quiz', () => {
  it('conferir trava a resposta e o pulo', () => {
    let s = quiz()
    s = transition(s, {
      type: 'ANSWER',
      questionId: 'q1',
      answer: { kind: 'choice', optionId: 'b' },
      now: NOW,
    })
    s = transition(s, { type: 'CHECK_ANSWER', questionId: 'q1', now: later(1) })
    expect(s.items.q1?.submittedAt).toBe(later(1))
    const answer = { kind: 'choice' as const, optionId: 'a' }
    expect(transition(s, { type: 'ANSWER', questionId: 'q1', answer, now: NOW })).toBe(s)
    expect(transition(s, { type: 'SKIP', questionId: 'q1', now: NOW })).toBe(s)
  })

  it('não confere sem resposta nem no modo "correção ao final"', () => {
    const s = quiz()
    expect(transition(s, { type: 'CHECK_ANSWER', questionId: 'q1', now: NOW })).toBe(s)
    let end = transition(createSession({ ...quizConfig, quizFeedback: 'end' }, 'e', NOW), {
      type: 'GENERATION_SUCCEEDED',
      questions: quizQuestions,
      now: NOW,
    })
    end = transition(end, {
      type: 'ANSWER',
      questionId: 'q1',
      answer: { kind: 'choice', optionId: 'a' },
      now: NOW,
    })
    expect(transition(end, { type: 'CHECK_ANSWER', questionId: 'q1', now: NOW })).toBe(end)
  })
})
