import { expect, it } from 'vitest'
import { createRateLimiter } from './rate-limit'

it('limita por chave dentro da janela e libera depois', () => {
  const limit = createRateLimiter({ limit: 2, windowMs: 1000 })
  expect(limit('a', 0).ok).toBe(true)
  expect(limit('a', 100).ok).toBe(true)
  expect(limit('a', 200)).toEqual({ ok: false, retryAfterSeconds: 1 })
  expect(limit('b', 200).ok).toBe(true)
  expect(limit('a', 1001).ok).toBe(true)
})
