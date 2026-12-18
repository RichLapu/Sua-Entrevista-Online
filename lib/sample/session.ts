import { SESSION_SCHEMA_VERSION, type Session } from '@/lib/schemas'

/**
 * Entrevista de exemplo, já respondida e avaliada, para a página /exemplo.
 * Texto escrito à mão (não vem da IA): mostra o resultado sem gastar cota nem pedir chave.
 * A vaga é a mesma do card da página inicial, para a história continuar.
 */
export const SAMPLE_SESSION: Session = {
  schemaVersion: SESSION_SCHEMA_VERSION,
  id: 'exemplo',
  createdAt: '2026-12-01T13:00:00.000Z',
  updatedAt: '2026-12-01T13:24:00.000Z',
  startedAt: '2026-12-01T13:00:20.000Z',
  completedAt: '2026-12-01T13:24:00.000Z',
  status: 'completed',
  currentIndex: 3,
  config: {
    role: 'Auxiliar de Contabilidade',
    level: 'junior',
    mode: 'interview',
    questionTypes: ['open', 'situational', 'behavioral'],
    questionCount: 4,
    difficulty: 'on_level',
    focus: 'mixed',
    language: 'pt-BR',
    quizFeedback: 'immediate',
    timerMinutes: null,
  },
  questions: [
    {
      id: 'q1',
      type: 'situational',
      competency: 'Conciliação bancária',
      prompt:
        'O extrato mostra uma tarifa que não está no razão. O que você faz antes de fechar a conciliação?',
      expectedPoints: [
        'Conferir a tarifa no extrato e no contrato ou pacote do banco',
        'Lançar a tarifa como despesa bancária na data do débito',
        'Refazer a conciliação até o saldo bater',
        'Registrar ou avisar quando a tarifa for indevida',
      ],
    },
    {
      id: 'q2',
      type: 'open',
      competency: 'Regime de competência',
      prompt:
        'A empresa pagou em dezembro o aluguel de janeiro. Em que mês essa despesa deve ser reconhecida, e por quê?',
      expectedPoints: [
        'Reconhecer a despesa em janeiro, mês a que se refere',
        'Em dezembro, registrar como despesa antecipada (ativo)',
        'Explicar a diferença entre regime de competência e de caixa',
      ],
    },
    {
      id: 'q3',
      type: 'behavioral',
      competency: 'Organização e prazos',
      prompt:
        'Conte sobre uma vez em que você teve várias entregas com o mesmo prazo. Como se organizou e qual foi o resultado?',
      expectedPoints: [
        'Situação concreta, com contexto',
        'Critério claro de priorização',
        'Ações tomadas, incluindo comunicação',
        'Resultado mensurável',
      ],
    },
    {
      id: 'q4',
      type: 'open',
      competency: 'Documentos fiscais',
      prompt:
        'Ao lançar uma nota fiscal de compra, o que você confere antes de registrá-la no sistema?',
      expectedPoints: [
        'Dados do emitente e do destinatário (CNPJ)',
        'Valores, impostos destacados e CFOP',
        'Validade da nota no portal da SEFAZ',
        'Correspondência com o pedido e o recebimento',
      ],
    },
  ],
  items: {
    q1: {
      skipped: false,
      submittedAt: '2026-12-01T13:05:10.000Z',
      answer: {
        kind: 'text',
        text: 'Primeiro confiro se a tarifa realmente aparece no extrato e se ela é cobrada normalmente pelo banco. Se for uma tarifa normal, faço o ajuste no razão para o saldo bater com o extrato e fecho a conciliação.',
      },
      evaluation: {
        score: 7.5,
        rubric: { correctness: 4, depth: 3, clarity: 5, examples: 2, levelFit: 4 },
        summary:
          'Correta e bem organizada, mas sem dizer como a tarifa entra na contabilidade nem o que fazer se ela for indevida.',
        strengths: [
          'Começa verificando a origem da diferença em vez de forçar o saldo.',
          'Separa a tarifa esperada da cobrança fora do padrão.',
        ],
        improvements: [
          'Diga como você registraria a tarifa (conta de despesas bancárias) e em que data, em vez de só "ajustar o razão".',
          'Inclua o caminho para uma tarifa indevida: registrar a pendência e acionar o banco ou o responsável.',
        ],
        referenceAnswer:
          'Antes de mexer em qualquer saldo, eu confiro a tarifa no extrato e comparo com o pacote de serviços contratado com o banco. Se ela é devida, faço o lançamento a débito em despesas bancárias e a crédito na conta do banco, com a data do débito no extrato, e refaço a conciliação até o saldo bater. Se a cobrança não estiver prevista, eu registro como pendência na conciliação, aviso meu supervisor e peço o estorno ao banco, para não esconder o problema só para fechar o mês.',
        star: [],
        studyTopics: ['Lançamento de despesas bancárias', 'Pendências na conciliação'],
        followUpQuestion: null,
      },
    },
    q2: {
      skipped: false,
      submittedAt: '2026-12-01T13:10:40.000Z',
      answer: {
        kind: 'text',
        text: 'A despesa é de janeiro, porque pelo regime de competência ela é reconhecida quando acontece o fato gerador e não quando o dinheiro sai. Em dezembro o pagamento vira um adiantamento no ativo, e em janeiro eu baixo esse adiantamento contra a despesa de aluguel.',
      },
      evaluation: {
        score: 9.2,
        rubric: { correctness: 5, depth: 5, clarity: 5, examples: 4, levelFit: 5 },
        summary:
          'Resposta completa: identifica o mês certo, explica o regime de competência e descreve os dois lançamentos.',
        strengths: [
          'Usa corretamente o regime de competência para justificar a resposta.',
          'Descreve o lançamento em dezembro (ativo) e a baixa em janeiro.',
        ],
        improvements: [
          'Poderia nomear a conta usada em dezembro, como "aluguéis a apropriar" ou "despesas antecipadas".',
        ],
        referenceAnswer:
          'A despesa pertence a janeiro, porque pelo regime de competência ela é reconhecida no período em que o imóvel é usado, não quando o dinheiro sai. Em dezembro eu registro o pagamento como despesa antecipada, por exemplo em aluguéis a apropriar, no ativo circulante. Em janeiro eu baixo esse valor contra a despesa de aluguel. Assim o resultado de dezembro não fica menor nem o de janeiro fica maior do que deveria.',
        star: [],
        studyTopics: [],
        followUpQuestion: null,
      },
    },
    q3: {
      skipped: false,
      submittedAt: '2026-12-01T13:17:30.000Z',
      answer: {
        kind: 'text',
        text: 'No estágio, no fechamento do mês, eu tinha que entregar a conciliação de três contas e organizar as notas para o contador no mesmo dia. Fiz uma lista e comecei pelo que o contador precisava primeiro, e no fim consegui entregar tudo.',
      },
      evaluation: {
        score: 6.4,
        rubric: { correctness: 4, depth: 3, clarity: 4, examples: 3, levelFit: 4 },
        summary:
          'Boa situação para a pergunta, mas a ação e o resultado ficaram genéricos: falta mostrar o critério e o efeito.',
        strengths: [
          'Escolhe uma experiência real e adequada ao nível.',
          'Mostra que priorizou pela necessidade de quem recebe a entrega.',
        ],
        improvements: [
          'Explique o critério da prioridade (prazo, impacto, dependência) e o que ficou para depois.',
          'Dê um resultado concreto: horário de entrega, retrabalho evitado ou retorno do contador.',
        ],
        referenceAnswer:
          'No meu estágio, no fechamento de outubro, eu precisava entregar a conciliação de três contas bancárias e separar as notas fiscais para o contador no mesmo dia. Como as notas eram a base para ele apurar os impostos, que tinham prazo legal, comecei por elas. Listei as tarefas, estimei o tempo de cada uma e avisei meu supervisor às 10h que a terceira conciliação poderia ficar para o fim da tarde. Entreguei as notas às 13h, duas conciliações às 16h e a última às 18h, sem pendências, e desde então uso essa lista em todo fechamento.',
        star: [
          {
            part: 'situation',
            status: 'present',
            note: 'Fechamento do mês no estágio, com várias entregas no mesmo dia.',
          },
          {
            part: 'task',
            status: 'present',
            note: 'Conciliar três contas e organizar as notas para o contador.',
          },
          {
            part: 'action',
            status: 'partial',
            note: 'Cita a lista e a prioridade, mas não o critério nem a comunicação.',
          },
          {
            part: 'result',
            status: 'partial',
            note: '"Consegui entregar tudo" não mostra prazo nem efeito.',
          },
        ],
        studyTopics: ['Método STAR', 'Priorização no fechamento mensal'],
        followUpQuestion:
          'Se não desse tempo de entregar tudo, o que você deixaria para depois e como avisaria?',
      },
      followUp: {
        prompt:
          'Se não desse tempo de entregar tudo, o que você deixaria para depois e como avisaria?',
        answer: {
          kind: 'text',
          text: 'Deixaria a conciliação da conta com menos movimento, porque não atrapalha a apuração dos impostos. Avisaria o supervisor logo cedo, dizendo o que ia atrasar e até quando eu entregaria.',
        },
        evaluation: {
          score: 8.1,
          rubric: { correctness: 4, depth: 4, clarity: 5, examples: 4, levelFit: 5 },
          summary:
            'Critério claro (impacto na apuração) e comunicação antecipada, com prazo de entrega.',
          strengths: [
            'Justifica a escolha pelo impacto, não pela facilidade.',
            'Avisa cedo e com novo prazo, em vez de esperar o atraso acontecer.',
          ],
          improvements: ['Poderia dizer como registraria a pendência para não esquecê-la.'],
          referenceAnswer:
            'Eu deixaria a conciliação da conta com menos movimento, porque ela não afeta a apuração dos impostos do dia. Logo pela manhã eu avisaria meu supervisor do que ia atrasar, do motivo e do novo prazo, e anotaria a pendência no controle do fechamento para ela não se perder.',
          star: [],
          studyTopics: [],
          followUpQuestion: null,
        },
      },
    },
    q4: {
      skipped: false,
      submittedAt: '2026-12-01T13:23:10.000Z',
      answer: {
        kind: 'text',
        text: 'Confiro o valor da nota e se o CNPJ é da empresa.',
      },
      evaluation: {
        score: 4.2,
        rubric: { correctness: 3, depth: 1, clarity: 4, examples: 1, levelFit: 2 },
        summary:
          'Correta no que diz, mas curta demais: deixa de fora impostos, validade da nota e conferência com o pedido.',
        strengths: ['Lembra de conferir o destinatário, um erro comum na entrada de notas.'],
        improvements: [
          'Inclua a conferência dos impostos destacados e do CFOP, que definem o lançamento.',
          'Cite a consulta da nota no portal da SEFAZ e a comparação com o pedido e o recebimento.',
        ],
        referenceAnswer:
          'Antes de lançar, eu confiro se a nota é mesmo para a nossa empresa, pelo CNPJ do destinatário, e quem é o emitente. Depois comparo itens, quantidades e valores com o pedido de compra e com o que foi recebido. Confiro os impostos destacados e o CFOP, porque eles definem como a nota vai ser escriturada e se há crédito de imposto. Por fim, consulto a chave de acesso no portal da SEFAZ para garantir que a nota é válida e não foi cancelada. Se algo não bate, eu não lanço e falo com compras ou com o fornecedor.',
        star: [],
        studyTopics: [
          'Conferência de notas fiscais de entrada',
          'CFOP',
          'Consulta de NF-e na SEFAZ',
        ],
        followUpQuestion: null,
      },
    },
  },
}
