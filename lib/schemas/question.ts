import { z } from 'zod'

const id = z.string().min(1).max(40)
const shortText = (max: number) => z.string().trim().min(1).max(max)

const QuestionBase = z.object({
  id,
  /** Competência avaliada (ex.: "Conciliação bancária", "Comunicação com o paciente"). */
  competency: shortText(80),
  prompt: shortText(1500),
})

export const ChoiceOption = z.object({ id, text: shortText(400) })
export type ChoiceOption = z.infer<typeof ChoiceOption>

export const MultipleChoiceQuestion = QuestionBase.extend({
  type: z.literal('multiple_choice'),
  options: z.array(ChoiceOption).min(2).max(6),
  correctOptionId: id,
  /** Por que a alternativa correta é correta (e as outras não). */
  explanation: shortText(1200),
}).refine((q) => q.options.some((o) => o.id === q.correctOptionId), {
  message: 'correctOptionId não corresponde a nenhuma alternativa.',
  path: ['correctOptionId'],
})

export const TrueFalseQuestion = QuestionBase.extend({
  type: z.literal('true_false'),
  correctAnswer: z.boolean(),
  explanation: shortText(1200),
})

/**
 * Questões abertas carregam pontos-chave esperados. Eles orientam a avaliação da IA
 * e só aparecem para a pessoa depois que ela responde.
 */
const OpenEnded = {
  expectedPoints: z.array(shortText(300)).min(1).max(6),
}

export const OpenQuestion = QuestionBase.extend({ type: z.literal('open'), ...OpenEnded })
export const SituationalQuestion = QuestionBase.extend({
  type: z.literal('situational'),
  ...OpenEnded,
})
export const BehavioralQuestion = QuestionBase.extend({
  type: z.literal('behavioral'),
  ...OpenEnded,
})
export const CodeQuestion = QuestionBase.extend({
  type: z.literal('code'),
  /** Trecho de código exibido como texto puro (nunca executado nem interpretado como HTML). */
  code: z.string().min(1).max(4000),
  codeLanguage: shortText(30),
  ...OpenEnded,
})

export const Question = z.discriminatedUnion('type', [
  MultipleChoiceQuestion,
  TrueFalseQuestion,
  OpenQuestion,
  SituationalQuestion,
  BehavioralQuestion,
  CodeQuestion,
])
export type Question = z.infer<typeof Question>

export type ObjectiveQuestion = Extract<Question, { type: 'multiple_choice' | 'true_false' }>
export type OpenEndedQuestion = Exclude<Question, ObjectiveQuestion>

export function isObjective(q: Question): q is ObjectiveQuestion {
  return q.type === 'multiple_choice' || q.type === 'true_false'
}

/** Lista de questões de um teste, com ids únicos. */
export const QuestionList = z
  .array(Question)
  .min(1)
  .max(15)
  .refine((qs) => new Set(qs.map((q) => q.id)).size === qs.length, {
    message: 'Ids de questão repetidos.',
  })
