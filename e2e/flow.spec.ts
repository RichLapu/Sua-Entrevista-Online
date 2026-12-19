import { type Page, type Route, expect, test } from '@playwright/test'
import {
  evaluation,
  generatedProfile,
  interviewQuestions,
  quizQuestions,
} from '../lib/test/fixtures'

/**
 * Fluxo completo com a IA simulada: as rotas /api/* são interceptadas no navegador,
 * então estes testes não dependem de chave nem de rede.
 */

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })

async function setup(page: Page, opts: { role: string; mode: 'Quiz' | 'Entrevista simulada' }) {
  await page.goto('/')
  await page.getByRole('link', { name: 'Montar meu teste' }).click()
  await page.getByText('Digitar o cargo', { exact: true }).click()
  await page.getByLabel('Cargo', { exact: true }).fill(opts.role)
  await page.getByRole('radio', { name: /Júnior/ }).check()
  await page.getByRole('radio', { name: new RegExp(opts.mode) }).check()
  await page.getByRole('button', { name: 'Montar meu teste' }).click()
}

test('quiz: monta, responde com correção imediata, conclui e refaz a fraca', async ({ page }) => {
  let release!: () => void
  const gate = new Promise<void>((r) => (release = r))
  await page.route('**/api/generate', async (route) => {
    await gate
    await json(route, { questions: quizQuestions, profile: generatedProfile })
  })

  await setup(page, { role: 'Auxiliar de Contabilidade', mode: 'Quiz' })
  await expect(
    page.getByText('Montando perguntas para Auxiliar de Contabilidade Júnior…'),
  ).toBeVisible()
  release()

  await expect(page.getByRole('heading', { name: /base principal da conciliação/ })).toBeVisible()
  await page.getByRole('radio', { name: /Extrato bancário/ }).check()
  await page.getByRole('button', { name: 'Conferir' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Correta' })).toBeVisible()

  // A resposta fica salva: recarregar não perde nada.
  await page.reload()
  await expect(page.getByRole('radio', { name: /Extrato bancário/ })).toBeChecked()
  await expect(page.getByRole('radio', { name: /Extrato bancário/ })).toBeDisabled()

  await page.getByRole('button', { name: /Próxima/ }).click()
  await page.getByRole('radio', { name: 'Verdadeiro' }).check()
  await page.getByRole('button', { name: 'Conferir' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Incorreta' })).toBeVisible()

  await page.getByRole('button', { name: 'Concluir teste' }).first().click()
  await expect(page).toHaveURL(/\/results\//)
  await expect(page.getByText('1 de 2 corretas')).toBeVisible()
  await expect(page.getByText('5', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Refazer a questão fraca' }).click()
  await expect(page).toHaveURL(/\/test\//)
  await expect(page.getByRole('heading', { name: /regime de competência/ })).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Ir para a questão' }).getByRole('button'),
  ).toHaveCount(1)
})

test('entrevista: avalia, oferece aprofundamento e pede confirmação ao concluir', async ({
  page,
}) => {
  await page.route('**/api/generate', (route) =>
    json(route, { questions: interviewQuestions, profile: generatedProfile }),
  )
  const evaluations: unknown[] = []
  await page.route('**/api/evaluate', async (route) => {
    evaluations.push(route.request().postDataJSON())
    await json(route, {
      evaluation: evaluation({ followUpQuestion: 'E se os dois casos forem graves?' }),
    })
  })

  await setup(page, { role: 'Enfermeiro', mode: 'Entrevista simulada' })
  await expect(page.getByRole('heading', { name: /Dois pacientes chamam/ })).toBeVisible()

  const submit = page.getByRole('button', { name: 'Enviar para avaliação' })
  await expect(submit).toBeDisabled()
  await page.getByLabel('Sua resposta').first().fill('Avalio a gravidade e aciono a equipe.')
  await submit.click()

  await expect(page.getByText('Resposta correta, mas pouco concreta.')).toBeVisible()
  await expect(page.getByText('E se os dois casos forem graves?')).toBeVisible()
  expect(evaluations).toHaveLength(1)
  expect(evaluations[0]).toMatchObject({
    context: { role: 'Enfermeiro', level: 'junior' },
    answer: 'Avalio a gravidade e aciono a equipe.',
  })

  await page.getByRole('button', { name: /Próxima/ }).click()
  await page.getByRole('button', { name: 'Concluir teste' }).first().click()
  await expect(page.getByText('Ainda há 1 questão sem resposta.')).toBeVisible()
  await page.getByRole('button', { name: 'Concluir mesmo assim' }).click()

  await expect(page).toHaveURL(/\/results\//)
  // (7,5 + 0) / 2, com a questão sem resposta contando zero.
  await expect(page.getByText('3,8', { exact: true })).toBeVisible()
  // Só a questão fraca (sem resposta) entra em "O que estudar", pela competência.
  await expect(
    page.getByRole('region', { name: 'O que estudar' }).getByText('Comunicação'),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Refazer a questão fraca' })).toBeVisible()
})

test('erro na geração mostra o motivo e permite tentar de novo', async ({ page }) => {
  let calls = 0
  await page.route('**/api/generate', (route) => {
    calls += 1
    return calls === 1
      ? json(route, { error: { code: 'rate_limited', retryable: true } }, 429)
      : json(route, { questions: quizQuestions, profile: generatedProfile })
  })

  await setup(page, { role: 'Vendedor', mode: 'Quiz' })
  await expect(page.getByText('Não deu para montar o teste')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Abrir configurações' })).toBeVisible()
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await expect(page.getByRole('heading', { name: /base principal da conciliação/ })).toBeVisible()
  expect(calls).toBe(2)
})

test('histórico lista o teste e apaga com confirmação', async ({ page }) => {
  await page.route('**/api/generate', (route) =>
    json(route, { questions: quizQuestions, profile: generatedProfile }),
  )
  await setup(page, { role: 'Analista de RH', mode: 'Quiz' })
  await expect(page.getByRole('heading', { name: /base principal/ })).toBeVisible()

  await page.getByRole('link', { name: 'Histórico' }).click()
  await expect(page.getByRole('link', { name: 'Analista de RH' })).toBeVisible()
  await expect(page.getByText('Em andamento')).toBeVisible()
  await page.getByRole('button', { name: 'Apagar: Analista de RH' }).click()
  await page.getByRole('button', { name: 'Apagar', exact: true }).click()
  await expect(page.getByText('Nenhum teste por aqui ainda.')).toBeVisible()
})

test('teste inexistente explica que os dados ficam no navegador', async ({ page }) => {
  await page.goto('/test/nao-existe')
  await expect(
    page.getByRole('heading', { name: 'Teste não encontrado neste navegador' }),
  ).toBeVisible()
})

test('configurações: apagar todos os dados limpa histórico, tema e chave', async ({ page }) => {
  await page.route('**/api/generate', (route) =>
    json(route, { questions: quizQuestions, profile: generatedProfile }),
  )
  await setup(page, { role: 'Recepcionista', mode: 'Quiz' })
  await expect(page.getByRole('heading', { name: /base principal/ })).toBeVisible()

  await page.getByRole('link', { name: /^(Configurações|Ajustes)$/ }).click()
  await page.getByLabel('Chave da API').fill('AIzaSyTESTKEY1234567890abcdef')
  await page.getByRole('button', { name: 'Salvar chave' }).click()
  await expect(page.getByText('Em uso nesta aba.')).toBeVisible()

  await page.getByRole('button', { name: 'Apagar todos os dados' }).click()
  await page.getByRole('button', { name: 'Sim, apagar tudo' }).click()
  await expect(page.getByText('Nada do Sua Entrevista Online ficou neste navegador.')).toBeVisible()
  await expect(page.getByText('Em uso nesta aba.')).toBeHidden()

  const leftovers = await page.evaluate(() =>
    [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((k) =>
      k.startsWith('seo:'),
    ),
  )
  expect(leftovers).toEqual([])
  await page.getByRole('link', { name: 'Histórico' }).click()
  await expect(page.getByText('Nenhum teste por aqui ainda.')).toBeVisible()
})

test('entrevista: responde falando e mostra ritmo e vícios da fala', async ({ page }) => {
  // Reconhecimento de voz simulado: devolve uma frase logo depois de começar.
  await page.addInitScript(() => {
    class FakeRecognition {
      onresult: ((e: unknown) => void) | null = null
      onerror: ((e: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() {
        setTimeout(() => {
          this.onresult?.({
            resultIndex: 0,
            results: [{ isFinal: true, 0: { transcript: 'então tipo eu avaliei a gravidade né' } }],
          })
        }, 200)
      }
      stop() {
        setTimeout(() => this.onend?.(), 20)
      }
      abort() {}
    }
    const w = window as unknown as Record<string, unknown>
    w.SpeechRecognition = FakeRecognition
    w.webkitSpeechRecognition = FakeRecognition
  })
  await page.route('**/api/generate', (route) =>
    json(route, { questions: interviewQuestions, profile: generatedProfile }),
  )
  await setup(page, { role: 'Enfermeiro', mode: 'Entrevista simulada' })

  await page.getByRole('button', { name: 'Responder falando' }).click()
  await expect(page.getByLabel('Sua resposta')).toHaveValue('Então tipo eu avaliei a gravidade né')
  await page.waitForTimeout(3000) // as métricas aparecem a partir de 3 s de fala
  await page.getByRole('button', { name: 'Parar de gravar' }).click()

  const summary = page.getByRole('region', { name: 'Sua fala' })
  await expect(summary).toBeVisible()
  await expect(summary).toContainText('“tipo” ×1')
  await expect(summary).toContainText('“né” ×1')
})

test('anúncio colado: a IA identifica cargo e nível e a avaliação recebe o anúncio', async ({
  page,
}) => {
  const posting =
    'Desenvolvedor(a) Web Fullstack\nPleno · Remoto\nRequisitos: PHP, ReactJS e MySQL.'
  let generateBody: { config: Record<string, unknown> } | undefined
  let evaluateBody: { context: Record<string, unknown> } | undefined
  await page.route('**/api/generate', (route) => {
    generateBody = route.request().postDataJSON()
    return json(route, {
      questions: interviewQuestions,
      profile: { role: 'Desenvolvedor(a) Web Fullstack', level: 'pleno' },
    })
  })
  await page.route('**/api/evaluate', (route) => {
    evaluateBody = route.request().postDataJSON()
    return json(route, { evaluation: evaluation() })
  })

  await page.goto('/setup')
  await page.getByLabel('Anúncio da vaga').fill(posting)
  await expect(page.getByRole('radio', { name: /Identificar no anúncio/ })).toBeChecked()
  await page.getByRole('radio', { name: /Entrevista simulada/ }).check()
  await page.getByRole('button', { name: 'Montar meu teste' }).click()

  await expect(page.getByText('Desenvolvedor(a) Web Fullstack', { exact: true })).toBeVisible()
  await expect(page.getByText(/Pleno · Entrevista simulada/)).toBeVisible()
  expect(generateBody?.config).not.toHaveProperty('role')
  expect(generateBody?.config).not.toHaveProperty('level')
  expect(generateBody?.config.jobPosting).toBe(posting)

  await page.getByLabel('Sua resposta').first().fill('Uso índices e analiso o plano da query.')
  await page.getByRole('button', { name: 'Enviar para avaliação' }).click()
  await expect
    .poll(() => evaluateBody?.context)
    .toMatchObject({
      role: 'Desenvolvedor(a) Web Fullstack',
      level: 'pleno',
      jobPosting: posting,
    })
})

test('anúncio vazio mostra o erro no campo do anúncio', async ({ page }) => {
  await page.goto('/setup')
  await page.getByRole('button', { name: 'Montar meu teste' }).click()
  await expect(page.getByText(/Cole o texto do anúncio da vaga/)).toBeVisible()
  await expect(page).toHaveURL(/\/setup$/)
})

test('currículo em PDF: lê o texto no navegador e tira e-mail e telefone', async ({ page }) => {
  await page.goto('/setup')
  await page.getByText('Adicionar seu currículo').click()
  await page.getByLabel('Anexar PDF').setInputFiles('e2e/fixtures/curriculo.pdf')
  await expect(page.getByText('Texto do PDF importado')).toBeVisible()
  const resume = page.getByLabel('Seu currículo')
  await expect(resume).toHaveValue(/Ana Souza[\s\S]*6 anos de experiencia em UBS/)
  await expect(resume).not.toHaveValue(/@|91234/)
})
