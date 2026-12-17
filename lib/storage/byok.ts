import { KEY_PREFIX, type KeyValueStorage, browserStorage } from './kv'

/**
 * Chave própria do Gemini (BYOK). Fica só no navegador.
 * Padrão: sessionStorage (some ao fechar a aba). Com "lembrar neste dispositivo": localStorage.
 *
 * Risco conhecido: qualquer script que rode na página (XSS) consegue ler o storage.
 * A mitigação é não ter XSS: nada de HTML vindo da IA e CSP estrita (Fase 4).
 */
export const BYOK_KEY = `${KEY_PREFIX}byok`

type Stores = { session: KeyValueStorage | null; local: KeyValueStorage | null }

const browserStores = (): Stores => ({
  session: browserStorage('session'),
  local: browserStorage('local'),
})

export function readApiKey(stores: Stores = browserStores()): string | null {
  return stores.session?.getItem(BYOK_KEY) ?? stores.local?.getItem(BYOK_KEY) ?? null
}

export function isApiKeyRemembered(stores: Stores = browserStores()): boolean {
  return stores.local?.getItem(BYOK_KEY) != null
}

export function saveApiKey(
  key: string,
  remember: boolean,
  stores: Stores = browserStores(),
): boolean {
  clearApiKey(stores)
  const target = remember ? stores.local : stores.session
  if (!target) return false
  try {
    target.setItem(BYOK_KEY, key.trim())
    return true
  } catch {
    return false
  }
}

export function clearApiKey(stores: Stores = browserStores()) {
  stores.session?.removeItem(BYOK_KEY)
  stores.local?.removeItem(BYOK_KEY)
}
