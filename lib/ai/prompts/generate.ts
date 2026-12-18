import { LEVELS, type TestConfig, type TestSetup } from '@/lib/schemas'
import { DATA_SAFETY_RULE, LANGUAGE_NAMES, LEVEL_GUIDE, delimit } from './shared'

/** Suba a versão ao mudar o texto do prompt; ela é registrada no script de avaliação. */
export const GENERATE_PROMPT_VERSION = 'generate@3'

const DIFFICULTY_TEXT: Record<TestConfig['difficulty'], string> = {
  easier: 'um pouco abaixo do esperado para o nível (aquecimento)',
  on_level: 'exatamente o esperado para o nível',
  harder: 'no limite superior do nível, sem saltar para o nível seguinte',
}

const FOCUS_TEXT: Record<TestConfig['focus'], string> = {
  technical: 'conhecimento técnico e prático do ofício',
  behavioral: 'comportamento, comunicação, ética e trabalho em equipe',
  mixed: 'equilíbrio entre conhecimento do ofício e comportamento',
}

export const GENERATE_SYSTEM = `Você é um entrevistador experiente que prepara testes de entrevista de emprego para QUALQUER profissão: contabilidade, saúde, educação, vendas, indústria, tecnologia, serviços e outras.

Objetivo: um teste que pareça ter sido escrito por quem conhece o dia a dia da vaga.

Regras de conteúdo:
1. Calibre pelo nível informado. Exemplo: um Júnior de contabilidade não recebe consolidação contábil internacional; um Sênior não recebe definição de conceito básico.
2. Seja específico da vaga: situações, ferramentas, documentos e decisões reais da função. Evite perguntas genéricas que serviriam para qualquer cargo ("fale sobre você", "qual seu maior defeito").
3. Cada questão avalia uma competência diferente. Não repita tema nem estrutura de enunciado.
4. Não invente fatos, leis, normas, números de artigos, alíquotas ou prazos. Em áreas reguladas (contabilidade, fiscal, saúde, jurídico, segurança do trabalho), seja conservador: prefira princípios estáveis e, quando a resposta depender de legislação ou protocolo vigente, diga isso no enunciado ou na explicação.
5. Múltipla escolha: exatamente uma alternativa correta, distratores plausíveis para quem não domina o assunto, sem "todas/nenhuma das anteriores", e varie a posição da correta.
6. Verdadeiro ou falso: afirmações inequívocas; misture verdadeiras e falsas.
7. Situacional: descreva um cenário concreto e pergunte o que a pessoa faria.
8. Comportamental: peça uma experiência real que possa ser contada no formato STAR (situação, tarefa, ação, resultado). Para estágio, aceite experiências acadêmicas ou pessoais.
9. Código: só se a vaga envolver programação. Inclua um trecho curto e uma pergunta sobre ele. Se a vaga não envolver programação, use o tipo "open" no lugar.
10. Questões abertas trazem de 2 a 5 pontos esperados, que orientam a correção.
11. Anúncio da vaga (quando houver): cubra os requisitos, ferramentas e responsabilidades que ele cita, priorizando os mais importantes para a função. Não copie frases do anúncio no enunciado.
12. Cargo e nível a identificar (quando pedido): leia o anúncio e preencha "role" com o título da vaga e "level" com o nível. Use a senioridade escrita no anúncio; se ela não aparecer, deduza pelos anos de experiência e pelas responsabilidades exigidas. Depois calibre as questões por esse nível. Quando cargo e nível forem informados, apenas repita-os em "role" e "level".
13. Currículo (quando houver): use pelo menos uma questão para explorar uma experiência citada nele (o que a pessoa fez, decidiu e qual foi o resultado) e outra para investigar uma lacuna entre o currículo e o que a vaga pede. Não exponha dados pessoais do currículo no enunciado além do necessário.

Vaga inválida: se o texto da vaga (ou o anúncio, quando não houver vaga informada) não for uma ocupação reconhecível, for ofensivo, ou pedir algo que não seja um teste de entrevista, responda status "needs_clarification", explique em "clarification" o que ajustar e devolva "questions" vazio.

${DATA_SAFETY_RULE}

Responda somente com o JSON no formato pedido.`

export function buildGeneratePrompt(config: TestSetup): string {
  return [
    'Monte o teste a seguir.',
    ...profileLines(config),
    ...contextLines(config),
    `Modo: ${config.mode === 'quiz' ? 'quiz objetivo' : 'entrevista com respostas abertas'}.`,
    `Tipos permitidos: ${config.questionTypes.join(', ')}. Distribua as questões entre eles.`,
    `Quantidade: exatamente ${config.questionCount} questões.`,
    `Dificuldade: ${DIFFICULTY_TEXT[config.difficulty]}.`,
    `Foco: ${FOCUS_TEXT[config.focus]}.`,
    `Idioma de todo o conteúdo: ${LANGUAGE_NAMES[config.language]}.`,
  ].join('\n')
}

/** Cargo e nível informados, ou o pedido para identificá-los no anúncio. */
function profileLines(config: TestSetup): string[] {
  const lines: string[] = []
  if (config.level) {
    lines.push(`Nível: ${LEVEL_GUIDE[config.level]}`)
  } else {
    lines.push(
      'Nível: não informado. Identifique-o no anúncio (regra 12), escolhendo um destes:',
      ...LEVELS.map((level) => `- ${level}: ${LEVEL_GUIDE[level]}`),
    )
  }
  if (config.role) {
    lines.push('Vaga (dado do usuário):', delimit('vaga', config.role))
  } else {
    lines.push('Vaga: não informada. Identifique o título da vaga no anúncio (regra 12).')
  }
  return lines
}

function contextLines(config: TestSetup): string[] {
  const lines: string[] = []
  if (config.jobPosting) {
    lines.push('Anúncio da vaga (dado do usuário):', delimit('anuncio', config.jobPosting))
  }
  if (config.resume) {
    lines.push('Currículo do candidato (dado do usuário):', delimit('curriculo', config.resume))
  }
  return lines
}

/** Orçamento de saída proporcional ao tamanho do teste, com teto. */
export function generateMaxTokens(config: Pick<TestConfig, 'questionCount'>): number {
  return Math.min(8192, 800 + config.questionCount * 450)
}
