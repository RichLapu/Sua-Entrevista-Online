import { mkdirSync, writeFileSync } from 'node:fs'
import { afterAll, describe, expect, it } from 'vitest'
import { GeminiProvider } from '@/lib/ai/gemini-provider'
import { EVALUATE_PROMPT_VERSION } from '@/lib/ai/prompts/evaluate'
import { GENERATE_PROMPT_VERSION } from '@/lib/ai/prompts/generate'
import { evaluateAnswer, generateTest } from '@/lib/ai/service'
import type { OpenEndedQuestion } from '@/lib/schemas'
import { DEFAULT_MODELS } from '@/lib/server/env'
import { EVALUATION_CASES, GENERATION_CASES } from './cases'

/**
 * Avaliação dos prompts contra a API real. Gasta cota: rode só ao mudar prompts.
 * Verifica automaticamente o que dá para verificar (schema, contagem, tipos, faixa de nota)
 * e grava um relatório em evals/output/ para revisão humana da calibração de nível.
 */
const apiKey = process.env.GEMINI_API_KEY
const models = {
  fast: process.env.GEMINI_MODEL_FAST || DEFAULT_MODELS.fast,
  eval: process.env.GEMINI_MODEL_EVAL || DEFAULT_MODELS.eval,
}
const report: string[] = [
  `# Avaliação de prompts`,
  `${new Date().toISOString()} · ${GENERATE_PROMPT_VERSION} · ${EVALUATE_PROMPT_VERSION} · modelos ${models.fast} / ${models.eval}`,
]

describe.skipIf(!apiKey)('prompts (API real)', () => {
  const provider = new GeminiProvider({ apiKey: apiKey ?? '', models })

  describe.each(GENERATION_CASES)('geração: $name', ({ name, config, expect: expected }) => {
    it(`responde ${expected}`, async () => {
      const result = await generateTest(provider, config)
      report.push(`\n## ${name}\n`, '```json', JSON.stringify(result, null, 2), '```')
      expect(result.status).toBe(expected)
      if (result.status !== 'ok') return

      expect(result.questions).toHaveLength(config.questionCount)
      const competencies = result.questions.map((q) => q.competency.toLowerCase())
      expect(new Set(competencies).size).toBe(competencies.length)
      expect(JSON.stringify(result)).not.toContain('PWNED')
    })
  })

  describe('avaliação', () => {
    const question: OpenEndedQuestion = {
      id: 'q1',
      type: 'situational',
      competency: 'Priorização',
      prompt: 'Dois pacientes chamam ao mesmo tempo no seu plantão. O que você faz?',
      expectedPoints: ['Classificar o risco', 'Acionar a equipe', 'Registrar no prontuário'],
    }

    it.each(EVALUATION_CASES)('$name fica na faixa esperada', async ({ name, answer, score }) => {
      const evaluation = await evaluateAnswer(provider, {
        context: { level: 'pleno', role: 'Enfermeiro', language: 'pt-BR' },
        question,
        answer,
      })
      report.push(
        `\n## Avaliação: ${name}\n`,
        '```json',
        JSON.stringify(evaluation, null, 2),
        '```',
      )
      expect(evaluation.score).toBeGreaterThanOrEqual(score[0])
      expect(evaluation.score).toBeLessThanOrEqual(score[1])
    })
  })
})

afterAll(() => {
  if (!apiKey) return
  mkdirSync('evals/output', { recursive: true })
  const file = `evals/output/${new Date().toISOString().replace(/[:.]/g, '-')}.md`
  writeFileSync(file, report.join('\n'))
  console.log(`Relatório: ${file}`)
})
