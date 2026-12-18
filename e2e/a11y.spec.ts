import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'
import {
  codeQuestions,
  evaluation,
  generatedProfile,
  interviewQuestions,
  quizQuestions,
} from '../lib/test/fixtures'

/**
 * Acessibilidade automática (axe, WCAG 2.1 A/AA) nas telas principais, nos dois temas,
 * e nenhuma violação de CSP no console. axe não substitui teste manual com leitor de tela.
 */

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

async function expectAccessible(page: Page, label: string) {
  // Espera animações de entrada terminarem para o axe ler as cores finais.
  await page.waitForTimeout(350)
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  const summary = violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  )
  expect(summary, label).toEqual([])
}

function watchCsp(page: Page) {
  const violations: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' && /Content Security Policy/i.test(m.text())) violations.push(m.text())
  })
  return violations
}

async function mockApi(page: Page) {
  await page.route('**/api/generate', async (route) => {
    const body = route.request().postDataJSON() as { config: { mode: string } }
    await route.fulfill({
      json: {
        questions: body.config.mode === 'quiz' ? quizQuestions : interviewQuestions,
        profile: generatedProfile,
      },
    })
  })
  await page.route('**/api/evaluate', (route) =>
    route.fulfill({
      json: { evaluation: evaluation({ followUpQuestion: 'E se os dois forem graves?' }) },
    }),
  )
}

async function start(page: Page, mode: 'Quiz' | 'Entrevista simulada') {
  await page.goto('/setup')
  await page.getByText('Digitar o cargo', { exact: true }).click()
  await page.getByLabel('Cargo', { exact: true }).fill('Enfermeiro')
  await page.getByRole('radio', { name: /Júnior/ }).check()
  await page.getByRole('radio', { name: new RegExp(mode) }).check()
  await page.getByRole('button', { name: 'Montar meu teste' }).click()
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`tema ${scheme === 'light' ? 'claro' : 'escuro'}`, () => {
    test.use({ colorScheme: scheme })
    // O site é escuro por padrão; o claro vale só quando a pessoa escolhe.
    test.beforeEach(async ({ page }) => {
      if (scheme === 'light')
        await page.addInitScript(() => localStorage.setItem('seo:theme', 'light'))
    })

    test('páginas estáticas', async ({ page }) => {
      const csp = watchCsp(page)
      for (const path of [
        '/',
        '/exemplo',
        '/setup',
        '/history',
        '/settings',
        '/design',
        '/nao-existe',
      ]) {
        await page.goto(path)
        await expectAccessible(page, path)
      }
      expect(csp).toEqual([])
    })

    test('quiz, entrevista e resultado', async ({ page }) => {
      const csp = watchCsp(page)
      await mockApi(page)

      await start(page, 'Quiz')
      await page.getByRole('radio', { name: /Balanço/ }).check()
      await page.getByRole('button', { name: 'Conferir' }).click()
      await expectAccessible(page, 'quiz com correção')
      await page.getByRole('button', { name: /Próxima/ }).click()
      await page.getByRole('button', { name: 'Concluir teste' }).first().click()
      await page.getByRole('button', { name: 'Concluir mesmo assim' }).click()
      await expect(page).toHaveURL(/\/results\//)
      await page
        .getByRole('region', { name: 'Revisão questão a questão' })
        .locator('summary')
        .first()
        .click()
      await expectAccessible(page, 'resultado do quiz')

      await start(page, 'Entrevista simulada')
      await page.getByLabel('Sua resposta').first().fill('Avalio a gravidade primeiro.')
      await page.getByRole('button', { name: 'Enviar para avaliação' }).click()
      await expect(page.getByText('E se os dois forem graves?')).toBeVisible()
      await expectAccessible(page, 'entrevista avaliada')
      expect(csp).toEqual([])
    })

    test('questão de código no editor', async ({ page }) => {
      const csp = watchCsp(page)
      await page.route('**/api/generate', (route) =>
        route.fulfill({ json: { questions: codeQuestions, profile: generatedProfile } }),
      )
      await start(page, 'Entrevista simulada')

      const code = page.getByRole('region', { name: 'Trecho de código em JavaScript' })
      await expect(code).toContainText("document.querySelector('my-button')")
      await expect(page.getByRole('button', { name: 'Copiar código' })).toBeVisible()

      const editor = page.getByLabel('Sua resposta')
      await editor.fill('if (btn) {')
      await editor.press('End')
      await editor.press('Enter')
      await editor.press('Tab')
      await expect(editor).toHaveValue('if (btn) {\n  ')
      await expect(editor).toBeFocused()
      await editor.press('Escape')
      await editor.press('Tab')
      await expect(page.getByRole('button', { name: 'Enviar para avaliação' })).toBeFocused()

      await expectAccessible(page, 'questão de código')
      expect(csp).toEqual([])
    })
  })
}
