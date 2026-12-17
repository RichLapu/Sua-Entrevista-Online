import { SESSION_SCHEMA_VERSION, type Session } from '@/lib/schemas'
import { KEY_PREFIX, type KeyValueStorage, keysWithPrefix } from './kv'
import { SESSION_KEY_PREFIX, createSessionStore } from './session-store'

type Stores = { local: KeyValueStorage | null; session: KeyValueStorage | null }

export type DataExport = {
  app: 'sua-entrevista-online'
  schemaVersion: number
  exportedAt: string
  sessions: Session[]
}

/**
 * Tudo o que o app guardou, em JSON legível. A chave BYOK fica de fora de propósito:
 * um arquivo exportado costuma ser compartilhado sem pensar.
 */
export function exportData(stores: Stores, now: string): DataExport {
  const sessions: Session[] = []
  const local = stores.local
  if (local) {
    const store = createSessionStore(local)
    for (const key of keysWithPrefix(local, SESSION_KEY_PREFIX)) {
      const result = store.load(key.slice(SESSION_KEY_PREFIX.length))
      if (result.ok && result.value) sessions.push(result.value)
    }
  }
  sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return {
    app: 'sua-entrevista-online',
    schemaVersion: SESSION_SCHEMA_VERSION,
    exportedAt: now,
    sessions,
  }
}

/** Apaga tudo o que tem o prefixo do app nos dois storages: sessões, preferências, tema e chave. */
export function clearAllData(stores: Stores): number {
  let removed = 0
  for (const storage of [stores.local, stores.session]) {
    if (!storage) continue
    for (const key of keysWithPrefix(storage, KEY_PREFIX)) {
      storage.removeItem(key)
      removed++
    }
  }
  return removed
}
