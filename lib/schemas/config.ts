import { z } from 'zod'

/** Níveis de senioridade da vaga. A ordem importa: vai do menos ao mais experiente. */
export const LEVELS = ['estagio', 'junior', 'pleno', 'senior', 'especialista'] as const
export const Level = z.enum(LEVELS)
export type Level = z.infer<typeof Level>

/** Quiz: correção objetiva no navegador. Entrevista: resposta aberta avaliada pela IA. */
export const MODES = ['quiz', 'interview'] as const
export const Mode = z.enum(MODES)
export type Mode = z.infer<typeof Mode>

export const QUESTION_TYPES = [
  'multiple_choice',
  'true_false',
  'open',
  'situational',
  'behavioral',
  'code',
] as const
export const QuestionType = z.enum(QUESTION_TYPES)
export type QuestionType = z.infer<typeof QuestionType>

/** Quais tipos de questão cada modo aceita. */
export const QUESTION_TYPES_BY_MODE = {
  quiz: ['multiple_choice', 'true_false'],
  interview: ['open', 'situational', 'behavioral', 'code'],
} as const satisfies Record<Mode, readonly QuestionType[]>

/** Dificuldade relativa ao nível escolhido, não absoluta. */
export const DIFFICULTIES = ['easier', 'on_level', 'harder'] as const
export const Difficulty = z.enum(DIFFICULTIES)
export type Difficulty = z.infer<typeof Difficulty>

export const FOCUSES = ['technical', 'behavioral', 'mixed'] as const
export const Focus = z.enum(FOCUSES)
export type Focus = z.infer<typeof Focus>

/** No Quiz: mostrar a correção ao confirmar cada questão ou só no resultado. */
export const QUIZ_FEEDBACK = ['immediate', 'end'] as const
export const QuizFeedback = z.enum(QUIZ_FEEDBACK)
export type QuizFeedback = z.infer<typeof QuizFeedback>

export const LANGUAGES = ['pt-BR', 'en', 'es'] as const
export const Language = z.enum(LANGUAGES)
export type Language = z.infer<typeof Language>

export const LIMITS = {
  roleMin: 2,
  roleMax: 120,
  questionCountMin: 3,
  questionCountMax: 15,
  timerMinutesMin: 5,
  timerMinutesMax: 120,
  /** Anúncio da vaga e currículo colados pela pessoa (opcionais). */
  contextMax: 5000,
} as const

/**
 * Texto longo colado (anúncio, currículo): aceita quebras de linha e tabulação, remove os
 * demais caracteres de controle. Vazio vira ausente. É dado do usuário, nunca instrução.
 */
const pastedText = z
  .string()
  .max(LIMITS.contextMax)
  .transform((s) => s.replace(/[^\P{Cc}\n\t]/gu, '').trim())
  .transform((s) => (s.length > 0 ? s : undefined))
  .optional()

/** Vaga em texto livre. É dado do usuário: nunca instrução para a IA. */
export const Role = z
  .string()
  .trim()
  .min(LIMITS.roleMin)
  .max(LIMITS.roleMax)
  // Sem quebras de linha nem caracteres de controle: o campo é um título de vaga.
  .regex(/^[^\p{Cc}]+$/u, 'Use apenas texto em uma linha.')

const configFields = z.object({
  level: Level,
  role: Role,
  /** Anúncio real da vaga: as perguntas cobrem o que ele pede. */
  jobPosting: pastedText,
  /** Currículo da pessoa: as perguntas exploram experiências e lacunas. */
  resume: pastedText,
  mode: Mode,
  questionTypes: z.array(QuestionType).min(1).max(QUESTION_TYPES.length),
  questionCount: z.number().int().min(LIMITS.questionCountMin).max(LIMITS.questionCountMax),
  difficulty: Difficulty,
  focus: Focus,
  language: Language,
  // Opcional na entrada: sessões salvas antes deste campo continuam válidas.
  quizFeedback: QuizFeedback.default('immediate'),
  /** Timer opcional, em minutos para o teste inteiro. null = sem timer. */
  timerMinutes: z.number().int().min(LIMITS.timerMinutesMin).max(LIMITS.timerMinutesMax).nullable(),
})

function checkQuestionTypes(
  config: { mode: Mode; questionTypes: QuestionType[] },
  ctx: z.RefinementCtx,
) {
  const allowed: readonly QuestionType[] = QUESTION_TYPES_BY_MODE[config.mode]
  const invalid = config.questionTypes.filter((t) => !allowed.includes(t))
  if (invalid.length > 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['questionTypes'],
      message: `Tipos não permitidos no modo ${config.mode}: ${invalid.join(', ')}`,
    })
  }
  if (new Set(config.questionTypes).size !== config.questionTypes.length) {
    ctx.addIssue({ code: 'custom', path: ['questionTypes'], message: 'Tipos repetidos.' })
  }
}

/** Configuração completa: cargo e nível conhecidos. É o que vale depois da geração. */
export const TestConfig = configFields.superRefine(checkQuestionTypes)
export type TestConfig = z.infer<typeof TestConfig>

/** Campos da montagem sem as regras cruzadas: para ler preferências antigas com tolerância. */
export const TestSetupFields = configFields.extend({
  role: Role.optional(),
  level: Level.optional(),
})

/**
 * Configuração da montagem. Com o anúncio colado, cargo e nível podem ficar em branco:
 * a IA os identifica no anúncio ao gerar o teste. Sem anúncio, os dois são obrigatórios.
 */
export const TestSetup = TestSetupFields.superRefine((setup, ctx) => {
  checkQuestionTypes(setup, ctx)
  if (setup.jobPosting) return
  if (!setup.role) ctx.addIssue({ code: 'custom', path: ['role'], message: 'Informe a vaga.' })
  if (!setup.level) ctx.addIssue({ code: 'custom', path: ['level'], message: 'Informe o nível.' })
})
export type TestSetup = z.infer<typeof TestSetup>

/** Cargo e nível que valem para o teste: os informados ou os identificados pela IA. */
export const JobProfile = z.object({ role: Role, level: Level })
export type JobProfile = z.infer<typeof JobProfile>

/** Padrões sensatos: o usuário pode começar sem abrir as configurações avançadas. */
export function defaultConfig(mode: Mode = 'quiz'): Omit<TestConfig, 'role' | 'level'> {
  return {
    mode,
    questionTypes:
      mode === 'quiz' ? ['multiple_choice', 'true_false'] : ['open', 'situational', 'behavioral'],
    questionCount: mode === 'quiz' ? 10 : 5,
    difficulty: 'on_level',
    focus: 'mixed',
    language: 'pt-BR',
    quizFeedback: 'immediate',
    timerMinutes: null,
  }
}
