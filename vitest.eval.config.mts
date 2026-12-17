import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/** Avaliação de prompts contra a API real (npm run eval:prompts). Lê o .env.local. */
try {
  process.loadEnvFile('.env.local')
} catch {
  // Sem .env.local: os testes que precisam da chave são pulados.
}

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./', import.meta.url)),
      'server-only': fileURLToPath(new URL('./lib/test/empty.ts', import.meta.url)),
    },
  },
  test: {
    include: ['evals/**/*.eval.ts'],
    testTimeout: 120_000,
    // Em sequência, para respeitar o limite por minuto da chave gratuita.
    fileParallelism: false,
    sequence: { concurrent: false },
  },
})
