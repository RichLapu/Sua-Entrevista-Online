import { z } from 'zod'
import { LEVELS, QUESTION_TYPES, STAR_PARTS, STAR_STATUSES } from '@/lib/schemas'

/**
 * Formato que pedimos ao modelo. É "achatado" de propósito: o suporte do Gemini a unions
 * é limitado, então todos os tipos de questão compartilham os mesmos campos (com null onde
 * não se aplicam). O servidor converte para o `Question` estrito do domínio e revalida.
 *
 * As descrições viram parte do schema enviado e orientam o modelo campo a campo.
 */
const text = (max: number, description: string) => z.string().max(max).describe(description)

export const RawQuestion = z.object({
  type: z.enum(QUESTION_TYPES).describe('Tipo da questão. Use somente os tipos pedidos.'),
  competency: text(80, 'Competência avaliada, em 2 a 5 palavras.'),
  prompt: text(1500, 'Enunciado completo, autocontido, no idioma pedido.'),
  options: z
    .array(text(400, 'Texto da alternativa, sem letra ou número na frente.'))
    .max(6)
    .describe('Só para multiple_choice: de 3 a 5 alternativas plausíveis. Vazio nos outros tipos.'),
  correctOptionIndex: z
    .number()
    .int()
    .min(0)
    .max(5)
    .nullable()
    .describe('Só para multiple_choice: índice (a partir de 0) da alternativa correta.'),
  correctAnswer: z.boolean().nullable().describe('Só para true_false: a afirmação é verdadeira?'),
  explanation: text(1200, 'Para multiple_choice e true_false: por que a resposta é a correta.')
    .nullable()
    .describe('Explicação do gabarito. null em questões abertas.'),
  expectedPoints: z
    .array(text(300, 'Um ponto que uma boa resposta deve cobrir.'))
    .max(6)
    .describe('Para questões abertas, situacionais, comportamentais e de código: 2 a 5 pontos.'),
  code: text(4000, 'Trecho de código, só para o tipo code.').nullable(),
  codeLanguage: text(30, 'Linguagem do trecho, só para o tipo code.').nullable(),
})
export type RawQuestion = z.infer<typeof RawQuestion>

export const RawGeneration = z.object({
  status: z
    .enum(['ok', 'needs_clarification'])
    .describe(
      'needs_clarification quando a vaga for sem sentido, ofensiva ou não for uma ocupação.',
    ),
  clarification: text(
    300,
    'Se needs_clarification: pedido curto e gentil de ajuste da vaga.',
  ).nullable(),
  role: text(
    120,
    'Título da vaga em uma linha, como aparece no anúncio (ex.: "Desenvolvedor(a) Web Fullstack"). Se a vaga foi informada, repita-a.',
  ).nullable(),
  level: z
    .enum(LEVELS)
    .nullable()
    .describe(
      'Nível da vaga. Se o nível foi informado, repita-o; senão, identifique pelo anúncio.',
    ),
  questions: z.array(RawQuestion).max(15),
})
export type RawGeneration = z.infer<typeof RawGeneration>

const score = z.number().int().min(0).max(5)

export const RawEvaluation = z.object({
  rubric: z
    .object({
      correctness: score.describe('Correção técnica/factual, 0 a 5.'),
      depth: score.describe('Profundidade e raciocínio, 0 a 5.'),
      clarity: score.describe('Clareza e organização, 0 a 5.'),
      examples: score.describe('Uso de exemplos concretos, 0 a 5.'),
      levelFit: score.describe('Aderência ao que se espera do nível, 0 a 5.'),
    })
    .describe('Notas por critério, seguindo a rubrica.'),
  score: z.number().min(0).max(10).describe('Nota geral de 0 a 10, coerente com a rubrica.'),
  summary: text(600, 'Veredito em 1 ou 2 frases, direto.'),
  strengths: z.array(text(400, 'Ponto forte específico desta resposta.')).max(4),
  improvements: z.array(text(400, 'O que faltou ou o que mudar, de forma acionável.')).max(4),
  referenceAnswer: text(
    2500,
    'Resposta ideal: como um candidato excelente deste nível responderia, em primeira pessoa e no tom falado de uma entrevista, com 80 a 180 palavras.',
  ),
  star: z
    .array(
      z.object({
        part: z.enum(STAR_PARTS).describe('Parte do STAR.'),
        status: z
          .enum(STAR_STATUSES)
          .describe('present: contou bem; partial: citou de leve; missing: faltou.'),
        note: text(240, 'Uma frase sobre esta parte na resposta do candidato.'),
      }),
    )
    .describe(
      'Só para questões behavioral: exatamente 4 itens, um por parte, na ordem situation, task, action, result. Vazio nos outros tipos.',
    ),
  studyTopics: z.array(text(120, 'Tema para estudar.')).max(5),
  followUpQuestion: text(600, 'Pergunta de aprofundamento, ou null se não for útil.').nullable(),
})
export type RawEvaluation = z.infer<typeof RawEvaluation>
