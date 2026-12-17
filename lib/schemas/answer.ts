import { z } from 'zod'

export const ANSWER_TEXT_MAX = 5000

export const Answer = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('choice'), optionId: z.string().min(1).max(40) }),
  z.object({ kind: z.literal('boolean'), value: z.boolean() }),
  z.object({ kind: z.literal('text'), text: z.string().max(ANSWER_TEXT_MAX) }),
])
export type Answer = z.infer<typeof Answer>

/** Uma resposta de texto em branco não conta como respondida. */
export function isAnswered(answer: Answer | undefined): answer is Answer {
  if (!answer) return false
  return answer.kind !== 'text' || answer.text.trim().length > 0
}
