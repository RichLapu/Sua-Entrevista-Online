import type { AppErrorCode, Difficulty, Focus, Level, Mode, QuestionType } from '@/lib/schemas'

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
  errors: {
    network: 'Sem conexão com o servidor. Confira sua internet e tente de novo.',
    timeout: 'A IA demorou demais para responder. Tente de novo.',
    rate_limited:
      'Muita gente usando agora e o limite gratuito da IA foi atingido. Tente em instantes.',
    invalid_response: 'A IA respondeu em um formato inesperado. Tente de novo.',
    blocked: 'A IA se recusou a responder este conteúdo. Ajuste o texto e tente de novo.',
    needs_clarification: 'Não entendemos a vaga. Revise o nome e tente de novo.',
    interrupted: 'A operação foi interrompida. Tente de novo.',
    invalid_key: 'A chave da API do Gemini não foi aceita. Confira a chave nas configurações.',
    misconfigured:
      'O servidor ainda não tem uma chave de IA configurada. Use sua própria chave nas configurações.',
    bad_request: 'Os dados enviados não são válidos. Recarregue a página e tente de novo.',
    server: 'Algo deu errado do nosso lado. Tente de novo.',
  } satisfies Record<AppErrorCode, string>,
  rubric: {
    correctness: 'Correção',
    depth: 'Profundidade',
    clarity: 'Clareza',
    examples: 'Exemplos concretos',
    levelFit: 'Aderência ao nível',
  },
} as const

export type Messages = typeof ptBR
