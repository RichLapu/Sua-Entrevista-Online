import { describe, expect, it, vi } from 'vitest'
import { createSessionStore } from '@/lib/storage/session-store'
import { memoryStorage } from '@/lib/storage/kv'
import { NOW, evaluation, interviewConfig, interviewQuestions } from '@/lib/test/fixtures'
import { createSession, transition } from './machine'
import { createSessionRepository } from './repository'
import { evaluationInput } from './selectors'

describe('repositório de sessões', () => {
  it('snapshots estáveis, gravação com aviso aos assinantes e remoção', () => {
    const repo = createSessionRepository(createSessionStore(memoryStorage()))
    expect(repo.read('x')).toEqual({ kind: 'missing' })

    const listener = vi.fn()
    repo.subscribe(listener)
    const s = createSession(interviewConfig, 'x', NOW)
    expect(repo.write(s)).toBe(true)
    expect(listener).toHaveBeenCalledTimes(1)

    const first = repo.read('x')
    expect(first).toEqual({ kind: 'ready', session: s })
    expect(repo.read('x')).toBe(first) // mesmo objeto: sem re-render à toa

    repo.remove('x')
    expect(repo.read('x')).toEqual({ kind: 'missing' })
  })

  it('se o storage falhar, mantém a sessão na memória e sinaliza o erro', () => {
    const repo = createSessionRepository(createSessionStore(null))
    const s = createSession(interviewConfig, 'y', NOW)
    expect(repo.write(s)).toBe(false)
    expect(repo.read('y')).toEqual({ kind: 'ready', session: s, saveError: 'unavailable' })
  })
})

describe('evaluationInput', () => {
  const text = (t: string) => ({ kind: 'text' as const, text: t })
  const base = transition(createSession(interviewConfig, 's', NOW), {
    type: 'GENERATION_SUCCEEDED',
    questions: interviewQuestions,
    now: NOW,
  })

  it('monta o pedido da resposta principal e do aprofundamento', () => {
    let s = transition(base, {
      type: 'ANSWER',
      questionId: 'i1',
      answer: text('minha resposta'),
      now: NOW,
    })
    s = transition(s, {
      type: 'SUBMIT_FOR_EVALUATION',
      questionId: 'i1',
      target: 'answer',
      now: NOW,
    })
    expect(evaluationInput(s)).toMatchObject({
      context: { level: 'junior', role: 'Enfermeiro', language: 'pt-BR' },
      question: { id: 'i1' },
      answer: 'minha resposta',
    })

    s = transition(s, {
      type: 'EVALUATION_SUCCEEDED',
      evaluation: evaluation({ followUpQuestion: 'E depois?' }),
      now: NOW,
    })
    s = transition(s, {
      type: 'ANSWER_FOLLOW_UP',
      questionId: 'i1',
      answer: text('chamo a equipe'),
      now: NOW,
    })
    s = transition(s, {
      type: 'SUBMIT_FOR_EVALUATION',
      questionId: 'i1',
      target: 'followUp',
      now: NOW,
    })
    expect(evaluationInput(s)?.followUp).toEqual({ prompt: 'E depois?', answer: 'chamo a equipe' })
  })

  it('sem avaliação pendente, devolve null', () => {
    expect(evaluationInput(base)).toBeNull()
  })
})
