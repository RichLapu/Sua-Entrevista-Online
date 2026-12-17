import { z } from 'zod'

const item = z.string().trim().min(1).max(400)
const criterion = z.number().int().min(0).max(5)

/** Rubrica explícita. Cada critério vai de 0 a 5. */
export const Rubric = z.object({
  correctness: criterion,
  depth: criterion,
  clarity: criterion,
  examples: criterion,
  levelFit: criterion,
})
export type Rubric = z.infer<typeof Rubric>
export const RUBRIC_CRITERIA = Object.keys(Rubric.shape) as (keyof Rubric)[]

/** Avaliação de uma resposta aberta, produzida pela IA e validada aqui. */
export const Evaluation = z.object({
  /** Nota de 0 a 10, com uma casa decimal no máximo. */
  score: z
    .number()
    .min(0)
    .max(10)
    .transform((n) => Math.round(n * 10) / 10),
  rubric: Rubric,
  summary: z.string().trim().min(1).max(600),
  strengths: z.array(item).max(4),
  improvements: z.array(item).max(4),
  /** Resposta de referência ou direção concreta de estudo. */
  referenceAnswer: z.string().trim().min(1).max(2500),
  studyTopics: z.array(z.string().trim().min(1).max(120)).max(5),
  /** Pergunta de aprofundamento opcional. null quando a resposta já foi suficiente. */
  followUpQuestion: z.string().trim().min(1).max(600).nullable(),
})
export type Evaluation = z.infer<typeof Evaluation>
