import { describe, expect, it } from 'vitest'
import { Session } from '@/lib/schemas'
import { computeResults } from '@/lib/session/results'
import { SAMPLE_SESSION } from './session'

describe('sessão de exemplo', () => {
  it('é uma sessão concluída válida (o mesmo schema do navegador)', () => {
    const parsed = Session.safeParse(SAMPLE_SESSION)
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true)
    expect(SAMPLE_SESSION.status).toBe('completed')
  })

  it('todas as questões têm resposta e avaliação', () => {
    for (const q of SAMPLE_SESSION.questions) {
      const item = SAMPLE_SESSION.items[q.id]
      expect(item?.answer, q.id).toBeDefined()
      expect(item?.evaluation, q.id).toBeDefined()
    }
  })

  it('mostra notas variadas: um ponto forte e algo para refazer', () => {
    const results = computeResults(SAMPLE_SESSION)
    expect(results.answered).toBe(SAMPLE_SESSION.questions.length)
    expect(results.best.length).toBeGreaterThan(0)
    expect(results.weakQuestionIds.length).toBeGreaterThan(0)
    expect(results.studyTopics.length).toBeGreaterThan(0)
  })

  it('STAR só aparece na questão comportamental', () => {
    for (const q of SAMPLE_SESSION.questions) {
      const star = SAMPLE_SESSION.items[q.id]?.evaluation?.star ?? []
      expect(star.length > 0, q.id).toBe(q.type === 'behavioral')
    }
  })
})
