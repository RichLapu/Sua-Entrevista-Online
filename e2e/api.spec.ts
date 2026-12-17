import { expect, test } from '@playwright/test'

/**
 * Rotas de IA no servidor de produção real (sem chamar o Gemini).
 * O servidor de teste roda sem GEMINI_API_KEY, então uma requisição válida
 * deve parar em "misconfigured" sem vazar detalhes.
 */
test.skip(({ isMobile }) => isMobile, 'API: basta um projeto')
test.skip(
  !!process.env.GEMINI_API_KEY,
  'com chave configurada, este teste chamaria a IA de verdade',
)

const config = {
  level: 'junior',
  role: 'Enfermeiro',
  mode: 'quiz',
  questionTypes: ['multiple_choice'],
  questionCount: 3,
  difficulty: 'on_level',
  focus: 'mixed',
  language: 'pt-BR',
  timerMinutes: null,
}

test('sem chave configurada, responde misconfigured', async ({ request }) => {
  const res = await request.post('/api/generate', { data: { config } })
  expect(res.status()).toBe(503)
  expect(await res.json()).toEqual({ error: { code: 'misconfigured', retryable: false } })
  expect(res.headers()['cache-control']).toBe('no-store')
})

test('corpo inválido é recusado antes de qualquer coisa', async ({ request }) => {
  const res = await request.post('/api/evaluate', {
    data: { answer: 'x' },
    headers: { 'x-gemini-api-key': 'user-key-aaaaaaaaaaaaaaaaaaaa' },
  })
  expect(res.status()).toBe(400)
})

test('chamada de outra origem é recusada', async ({ request }) => {
  const res = await request.post('/api/generate', {
    data: { config },
    headers: { origin: 'https://outro-site.example' },
  })
  expect(res.status()).toBe(400)
})

test('GET não é permitido', async ({ request }) => {
  expect((await request.get('/api/generate')).status()).toBe(405)
})
