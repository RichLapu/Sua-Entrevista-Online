import { describe, expect, it } from 'vitest'
import type { AppError, Session } from '@/lib/schemas'
import { Session as SessionSchema } from '@/lib/schemas'
import {
  evaluation,
  interviewConfig,
  interviewQuestions,
  later,
  NOW,
  quizConfig,
  quizQuestions,
  withoutProfile,
} from '@/lib/test/fixtures'
import { canFinish, createSession, transition } from './machine'
import { evaluationInput, gradeObjective, progress } from './selectors'

const networkError: AppError = { code: 'network', message: 'Sem conexão.', retryable: true }

function startedQuiz(): Session {
  return transition(createSession(quizConfig, 's1', NOW), {
    type: 'GENERATION_SUCCEEDED',
    questions: quizQuestions,
    now: later(1),
  })
}

function startedInterview(): Session {
  return transition(createSession(interviewConfig, 's2', NOW), {
    type: 'GENERATION_SUCCEEDED',
    questions: interviewQuestions,
    now: later(1),
  })
}

describe('geração', () => {
  it('começa em generating e vai para in_progress com as questões', () => {
    const s = startedQuiz()
    expect(s.status).toBe('in_progress')
    expect(s.questions).toHaveLength(2)
    expect(Object.keys(s.items)).toEqual(['q1', 'q2'])
    expect(s.startedAt).toBe(later(1))
    expect(s.updatedAt).toBe(later(1))
  })

  it('falha vai para error e retry volta para generating', () => {
    const failed = transition(createSession(quizConfig, 's1', NOW), {
      type: 'GENERATION_FAILED',
      error: networkError,
      now: later(1),
    })
    expect(failed.status).toBe('error')
    expect(failed.error).toEqual(networkError)

    const retried = transition(failed, { type: 'RETRY_GENERATION', now: later(2) })
    expect(retried.status).toBe('generating')
    expect(retried.error).toBeUndefined()
  })

  it('preenche cargo e nível identificados no anúncio', () => {
    const rest = withoutProfile(quizConfig)
    const fromPosting = { ...rest, jobPosting: 'Anúncio da vaga' }
    const s = transition(createSession(fromPosting, 's1', NOW), {
      type: 'GENERATION_SUCCEEDED',
      questions: quizQuestions,
      profile: { role: 'Analista Fiscal', level: 'pleno' },
      now: later(1),
    })
    expect(s.config.role).toBe('Analista Fiscal')
    expect(s.config.level).toBe('pleno')
    expect(SessionSchema.safeParse(s).success).toBe(true)
  })

  it('o cargo e o nível informados prevalecem sobre os do anúncio', () => {
    const s = transition(createSession(quizConfig, 's1', NOW), {
      type: 'GENERATION_SUCCEEDED',
      questions: quizQuestions,
      profile: { role: 'Outro cargo', level: 'senior' },
      now: later(1),
    })
    expect(s.config.role).toBe(quizConfig.role)
    expect(s.config.level).toBe(quizConfig.level)
  })

  it('ignora lista de questões vazia', () => {
    const s = createSession(quizConfig, 's1', NOW)
    expect(transition(s, { type: 'GENERATION_SUCCEEDED', questions: [], now: NOW })).toBe(s)
  })
})

describe('transições inválidas', () => {
  it('devolvem o mesmo objeto', () => {
    const generating = createSession(quizConfig, 's1', NOW)
    expect(transition(generating, { type: 'FINISH', now: NOW })).toBe(generating)
    expect(transition(generating, { type: 'GO_TO', index: 1, now: NOW })).toBe(generating)

    const s = startedQuiz()
    expect(transition(s, { type: 'GO_TO', index: 9, now: NOW })).toBe(s)
    expect(transition(s, { type: 'RETRY_GENERATION', now: NOW })).toBe(s)
    expect(
      transition(s, {
        type: 'ANSWER',
        questionId: 'nope',
        answer: { kind: 'boolean', value: true },
        now: NOW,
      }),
    ).toBe(s)
    // Quiz não envia respostas para avaliação da IA.
    expect(
      transition(s, {
        type: 'SUBMIT_FOR_EVALUATION',
        questionId: 'q1',
        target: 'answer',
        now: NOW,
      }),
    ).toBe(s)
  })
})

describe('quiz', () => {
  it('responde, navega, pula e termina', () => {
    let s = startedQuiz()
    s = transition(s, {
      type: 'ANSWER',
      questionId: 'q1',
      answer: { kind: 'choice', optionId: 'a' },
      now: later(2),
    })
    expect(progress(s)).toEqual({ answered: 1, total: 2 })

    s = transition(s, { type: 'SKIP', questionId: 'q2', now: later(3) })
    expect(s.items.q2?.skipped).toBe(true)
    expect(s.currentIndex).toBe(1)

    s = transition(s, { type: 'GO_TO', index: 0, now: later(4) })
    expect(s.currentIndex).toBe(0)

    expect(canFinish(s)).toBe(true)
    s = transition(s, { type: 'FINISH', now: later(5) })
    expect(s.status).toBe('completed')
    expect(s.completedAt).toBe(later(5))
  })

  it('responder uma questão pulada desfaz o pulo', () => {
    let s = transition(startedQuiz(), { type: 'SKIP', questionId: 'q1', now: NOW })
    s = transition(s, {
      type: 'ANSWER',
      questionId: 'q1',
      answer: { kind: 'choice', optionId: 'b' },
      now: NOW,
    })
    expect(s.items.q1?.skipped).toBe(false)
  })

  it('corrige questões objetivas no navegador', () => {
    const [mc, tf] = quizQuestions
    if (mc?.type !== 'multiple_choice' || tf?.type !== 'true_false') throw new Error('fixture')
    expect(gradeObjective(mc, { kind: 'choice', optionId: 'a' })).toBe(true)
    expect(gradeObjective(mc, { kind: 'choice', optionId: 'b' })).toBe(false)
    expect(gradeObjective(mc, { kind: 'boolean', value: true })).toBe(false)
    expect(gradeObjective(tf, { kind: 'boolean', value: false })).toBe(true)
    expect(gradeObjective(tf, undefined)).toBeNull()
  })
})

describe('entrevista', () => {
  const text = (t: string) => ({ kind: 'text' as const, text: t })

  it('não envia resposta em branco', () => {
    let s = startedInterview()
    s = transition(s, { type: 'ANSWER', questionId: 'i1', answer: text('  '), now: NOW })
    expect(
      transition(s, {
        type: 'SUBMIT_FOR_EVALUATION',
        questionId: 'i1',
        target: 'answer',
        now: NOW,
      }),
    ).toBe(s)
  })

  it('o pedido de avaliação leva o anúncio da vaga quando houver', () => {
    let s = startedInterview()
    s = { ...s, config: { ...s.config, jobPosting: 'Requisitos: triagem.' } }
    s = transition(s, { type: 'ANSWER', questionId: 'i1', answer: text('Avalio.'), now: NOW })
    s = transition(s, {
      type: 'SUBMIT_FOR_EVALUATION',
      questionId: 'i1',
      target: 'answer',
      now: NOW,
    })
    expect(evaluationInput(s)?.context).toEqual({
      level: interviewConfig.level,
      role: interviewConfig.role,
      language: interviewConfig.language,
      jobPosting: 'Requisitos: triagem.',
    })
  })

  it('avalia, cria follow-up, avalia o follow-up e termina', () => {
    let s = startedInterview()
    s = transition(s, {
      type: 'ANSWER',
      questionId: 'i1',
      answer: text('Avalio a gravidade.'),
      now: later(2),
    })
    s = transition(s, {
      type: 'SUBMIT_FOR_EVALUATION',
      questionId: 'i1',
      target: 'answer',
      now: later(3),
    })
    expect(s.status).toBe('evaluating')
    expect(s.pending).toEqual({ questionId: 'i1', target: 'answer' })
    expect(canFinish(s)).toBe(false)

    s = transition(s, {
      type: 'EVALUATION_SUCCEEDED',
      evaluation: evaluation({ followUpQuestion: 'Qual protocolo você usaria?' }),
      now: later(4),
    })
    expect(s.status).toBe('in_progress')
    expect(s.items.i1?.followUp?.prompt).toBe('Qual protocolo você usaria?')

    // Resposta avaliada fica congelada.
    expect(
      transition(s, { type: 'ANSWER', questionId: 'i1', answer: text('outra'), now: NOW }),
    ).toBe(s)

    s = transition(s, {
      type: 'ANSWER_FOLLOW_UP',
      questionId: 'i1',
      answer: text('Manchester.'),
      now: later(5),
    })
    expect(canFinish(s)).toBe(false) // follow-up respondido e ainda sem avaliação

    s = transition(s, {
      type: 'SUBMIT_FOR_EVALUATION',
      questionId: 'i1',
      target: 'followUp',
      now: later(6),
    })
    s = transition(s, {
      type: 'EVALUATION_SUCCEEDED',
      evaluation: evaluation({ score: 9, followUpQuestion: 'Mais uma?' }),
      now: later(7),
    })
    expect(s.items.i1?.followUp?.evaluation?.score).toBe(9)
    expect(s.items.i1?.followUp?.prompt).toBe('Qual protocolo você usaria?')

    expect(canFinish(s)).toBe(true)
    expect(transition(s, { type: 'FINISH', now: later(8) }).status).toBe('completed')
  })

  it('falha na avaliação preserva a resposta e permite tentar de novo', () => {
    let s = startedInterview()
    s = transition(s, {
      type: 'ANSWER',
      questionId: 'i2',
      answer: text('Contei com calma.'),
      now: NOW,
    })
    s = transition(s, {
      type: 'SUBMIT_FOR_EVALUATION',
      questionId: 'i2',
      target: 'answer',
      now: NOW,
    })
    s = transition(s, { type: 'EVALUATION_FAILED', error: networkError, now: NOW })

    expect(s.status).toBe('in_progress')
    expect(s.items.i2?.answer).toEqual(text('Contei com calma.'))
    expect(s.items.i2?.evaluationError).toEqual(networkError)

    s = transition(s, {
      type: 'SUBMIT_FOR_EVALUATION',
      questionId: 'i2',
      target: 'answer',
      now: NOW,
    })
    expect(s.status).toBe('evaluating')
  })
})

it('toda sessão produzida pela máquina passa no schema', () => {
  let s = startedInterview()
  s = transition(s, {
    type: 'ANSWER',
    questionId: 'i1',
    answer: { kind: 'text', text: 'abc' },
    now: NOW,
  })
  s = transition(s, { type: 'SUBMIT_FOR_EVALUATION', questionId: 'i1', target: 'answer', now: NOW })
  expect(SessionSchema.safeParse(s).success).toBe(true)
})
