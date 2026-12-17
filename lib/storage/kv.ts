/** O mínimo da Web Storage API de que precisamos. Facilita testar sem navegador. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

/** Prefixo de todas as chaves do app: "apagar meus dados" remove só o que é nosso. */
export const KEY_PREFIX = 'seo:'

export function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const map = new Map(Object.entries(initial))
  return {
    get length() {
      return map.size
    },
    key: (i) => Array.from(map.keys())[i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
  }
}

/**
 * Acesso seguro ao storage do navegador. Retorna null no servidor ou quando o navegador
 * bloqueia o acesso (modo privado restrito, cookies desativados).
 */
export function browserStorage(kind: 'local' | 'session'): KeyValueStorage | null {
  if (typeof window === 'undefined') return null
  try {
    const storage = kind === 'local' ? window.localStorage : window.sessionStorage
    const probe = `${KEY_PREFIX}probe`
    storage.setItem(probe, '1')
    storage.removeItem(probe)
    return storage
  } catch {
    return null
  }
}

export function keysWithPrefix(storage: KeyValueStorage, prefix: string): string[] {
  const keys: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key?.startsWith(prefix)) keys.push(key)
  }
  return keys
}

export function isQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
  )
}
