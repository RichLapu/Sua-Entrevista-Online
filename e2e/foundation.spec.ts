import { expect, test } from '@playwright/test'

test('a página inicial explica o produto em uma frase', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Treine a entrevista antes da entrevista.' }),
  ).toBeVisible()
  await expect(page.getByText('O servidor não guarda nada.')).toBeVisible()
})

test('o tema escolhido sobrevive ao recarregar, sem flash', async ({ page }) => {
  await page.goto('/')
  const html = page.locator('html')
  await expect(html).not.toHaveAttribute('data-theme')

  const toggle = page.getByRole('button', { name: /Tema:/ })
  await toggle.click() // automático → claro
  await toggle.click() // claro → escuro
  await expect(html).toHaveAttribute('data-theme', 'dark')

  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expect(toggle).toHaveAccessibleName('Tema: Escuro. Clique para trocar.')

  await toggle.click() // escuro → automático
  await expect(html).not.toHaveAttribute('data-theme')
})

test('o link "pular para o conteúdo" aparece no teclado', async ({ page, isMobile }) => {
  test.skip(isMobile, 'navegação por Tab só no desktop')
  await page.goto('/')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Pular para o conteúdo' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeVisible()
})

test('o guia visual carrega e rota desconhecida mostra 404 próprio', async ({ page }) => {
  await page.goto('/design')
  await expect(
    page.getByRole('heading', { name: 'O caderno de um mentor exigente.' }),
  ).toBeVisible()

  const response = await page.goto('/nao-existe')
  expect(response?.status()).toBe(404)
  await expect(page.getByText('Essa página não existe, ou ainda não existe.')).toBeVisible()
})
