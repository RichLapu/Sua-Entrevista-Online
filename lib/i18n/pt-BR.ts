import type { Difficulty, Focus, Level, Mode, QuestionType } from '@/lib/schemas'

/**
 * Textos da interface em português do Brasil.
 * Toda string visível mora aqui. Para outro idioma, crie um arquivo com o mesmo formato (`Messages`).
 */
export const ptBR = {
  app: {
    name: 'Sua Entrevista Online',
    tagline: 'Treine a entrevista antes da entrevista.',
    description:
      'Simulador de entrevistas de emprego com IA, para qualquer profissão. Seus dados ficam no seu navegador.',
  },
  nav: {
    skipToContent: 'Pular para o conteúdo',
    home: 'Início',
    history: 'Histórico',
    primary: 'Navegação principal',
  },
  theme: {
    label: 'Tema',
    system: 'Automático',
    light: 'Claro',
    dark: 'Escuro',
    switchTo: (name: string) => `Tema: ${name}. Clique para trocar.`,
  },
  footer: {
    privacy: 'Suas respostas e seu histórico ficam só neste navegador. O servidor não guarda nada.',
    portfolio: 'Projeto de portfólio.',
  },
  levels: {
    estagio: {
      label: 'Estágio',
      hint: 'Fundamentos e vontade de aprender. Sem exigir experiência prévia.',
    },
    junior: {
      label: 'Júnior',
      hint: 'Rotina do dia a dia com supervisão. Conceitos aplicados a casos simples.',
    },
    pleno: {
      label: 'Pleno',
      hint: 'Autonomia nas entregas. Casos com exceções e decisões de prioridade.',
    },
    senior: {
      label: 'Sênior',
      hint: 'Problemas ambíguos, trade-offs e orientação de outras pessoas.',
    },
    especialista: {
      label: 'Especialista / Lead',
      hint: 'Visão de área, padrões, risco e decisões que afetam o time todo.',
    },
  } satisfies Record<Level, { label: string; hint: string }>,
  modes: {
    quiz: {
      label: 'Quiz',
      hint: 'Múltipla escolha e verdadeiro ou falso, com correção na hora.',
    },
    interview: {
      label: 'Entrevista simulada',
      hint: 'Uma pergunta por vez, resposta aberta e retorno detalhado da IA.',
    },
  } satisfies Record<Mode, { label: string; hint: string }>,
  questionTypes: {
    multiple_choice: 'Múltipla escolha',
    true_false: 'Verdadeiro ou falso',
    open: 'Resposta aberta',
    situational: 'Situacional',
    behavioral: 'Comportamental (STAR)',
    code: 'Código',
  } satisfies Record<QuestionType, string>,
  difficulties: {
    easier: 'Mais leve',
    on_level: 'No nível',
    harder: 'Puxada',
  } satisfies Record<Difficulty, string>,
  focuses: {
    technical: 'Técnico',
    behavioral: 'Comportamental',
    mixed: 'Misto',
  } satisfies Record<Focus, string>,
  roleSuggestions: [
    'Auxiliar de Contabilidade',
    'Desenvolvedor Web',
    'Enfermeiro',
    'Analista de Marketing',
    'Assistente Administrativo',
    'Vendedor',
    'Professor de Matemática',
    'Analista de RH',
  ],
  rubric: {
    correctness: 'Correção',
    depth: 'Profundidade',
    clarity: 'Clareza',
    examples: 'Exemplos concretos',
    levelFit: 'Aderência ao nível',
  },
} as const

export type Messages = typeof ptBR
