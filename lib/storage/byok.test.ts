import { expect, it } from 'vitest'
import { BYOK_KEY, clearApiKey, isApiKeyRemembered, readApiKey, saveApiKey } from './byok'
import { memoryStorage } from './kv'

it('guarda na sessão por padrão e no local só se pedir para lembrar', () => {
  const stores = { session: memoryStorage(), local: memoryStorage() }

  saveApiKey(' chave-1 ', false, stores)
  expect(stores.session.getItem(BYOK_KEY)).toBe('chave-1')
  expect(stores.local.getItem(BYOK_KEY)).toBeNull()
  expect(isApiKeyRemembered(stores)).toBe(false)

  saveApiKey('chave-2', true, stores)
  expect(stores.session.getItem(BYOK_KEY)).toBeNull()
  expect(readApiKey(stores)).toBe('chave-2')
  expect(isApiKeyRemembered(stores)).toBe(true)

  clearApiKey(stores)
  expect(readApiKey(stores)).toBeNull()
})
