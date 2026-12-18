import type { Evaluation, Question, TestConfig } from '@/lib/schemas'

export const NOW = '2026-12-17T12:00:00.000Z'
export const later = (minutes: number) => new Date(Date.parse(NOW) + minutes * 60_000).toISOString()

export const quizConfig: TestConfig = {
  level: 'junior',
  role: 'Auxiliar de Contabilidade',
  mode: 'quiz',
  questionTypes: ['multiple_choice', 'true_false'],
  questionCount: 3,
  difficulty: 'on_level',
  focus: 'technical',
  language: 'pt-BR',
  quizFeedback: 'immediate',
  timerMinutes: null,
}

export const interviewConfig: TestConfig = {
  ...quizConfig,
  role: 'Enfermeiro',
  mode: 'interview',
  questionTypes: ['open', 'situational', 'behavioral'],
  focus: 'mixed',
}

export const quizQuestions: Question[] = [
  {
    id: 'q1',
    type: 'multiple_choice',
    competency: 'Conciliação bancária',
    prompt: 'Qual documento é a base principal da conciliação bancária?',
    options: [
      { id: 'a', text: 'Extrato bancário' },
      { id: 'b', text: 'Balanço patrimonial' },
      { id: 'c', text: 'Nota fiscal de serviço' },
    ],
    correctOptionId: 'a',
    explanation: 'A conciliação confronta os lançamentos internos com o extrato do banco.',
  },
  {
    id: 'q2',
    type: 'true_false',
    competency: 'Regime de competência',
    prompt: 'No regime de competência, a receita é reconhecida quando o dinheiro entra no caixa.',
    correctAnswer: false,
    explanation:
      'Ela é reconhecida quando o fato gerador ocorre, independentemente do recebimento.',
  },
]

export const interviewQuestions: Question[] = [
  {
    id: 'i1',
    type: 'situational',
    competency: 'Priorização',
    prompt: 'Dois pacientes chamam ao mesmo tempo. O que você faz?',
    expectedPoints: ['Avaliar gravidade', 'Comunicar a equipe'],
  },
  {
    id: 'i2',
    type: 'behavioral',
    competency: 'Comunicação',
    prompt: 'Conte sobre uma vez em que precisou dar uma notícia difícil.',
    expectedPoints: ['Situação clara', 'Ação concreta', 'Resultado'],
  },
]

export const codeQuestions: Question[] = [
  {
    id: 'c1',
    type: 'code',
    competency: 'Eventos no DOM',
    prompt: 'O clique não funciona. Encontre o erro e corrija o trecho.',
    code: "const btn = document.querySelector('my-button') // falta algo?\nbtn.addEventListener('click', () => {\n  console.log('Clicado', 42)\n})",
    codeLanguage: 'js',
    expectedPoints: ['Seletor de id usa #', 'Checar se o elemento existe'],
  },
]

export function evaluation(overrides: Partial<Evaluation> = {}): Evaluation {
  return {
    score: 7.5,
    rubric: { correctness: 4, depth: 3, clarity: 4, examples: 3, levelFit: 4 },
    summary: 'Resposta correta, mas pouco concreta.',
    strengths: ['Prioriza pela gravidade'],
    improvements: ['Citar um protocolo de triagem'],
    referenceAnswer: 'Avalio rapidamente a gravidade de cada chamado...',
    star: [],
    studyTopics: ['Classificação de risco'],
    followUpQuestion: null,
    ...overrides,
  }
}

/** Configuração sem cargo e nível, como chega quando a pessoa só cola o anúncio. */
export function withoutProfile({ role, level, ...rest }: TestConfig) {
  void role
  void level
  return rest
}

/** Perfil que a API devolve com as questões. Nos testes, o cargo digitado prevalece. */
export const generatedProfile = { role: 'Enfermeiro', level: 'junior' } as const
