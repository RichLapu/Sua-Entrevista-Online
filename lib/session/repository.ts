import type { Session } from '@/lib/schemas'
import { getSessionStore } from '@/lib/storage/client'
import {
  SESSION_KEY_PREFIX,
  type SessionStore,
  type SessionSummary,
  type StoreError,
} from '@/lib/storage/session-store'

/**
 * Repositório de sessões do navegador: cache em memória sobre o SessionStore, com
 * assinatura para `useSyncExternalStore`. Snapshots são estáveis (mesmo objeto até mudar),
 * e mudanças feitas em outra aba chegam pelo evento "storage".
 */
export type SessionSnapshot =
  | { kind: 'loading' }
  | { kind: 'ready'; session: Session; saveError?: StoreError }
  | { kind: 'missing' }
  | { kind: 'error'; error: StoreError }

export const LOADING: SessionSnapshot = { kind: 'loading' }

export function createSessionRepository(store: SessionStore) {
  const cache = new Map<string, SessionSnapshot>()
  const listeners = new Set<() => void>()
  let summaries: SessionSummary[] | null = null
  const notify = () => {
    summaries = null
    listeners.forEach((l) => l())
  }

  function read(id: string): SessionSnapshot {
    const cached = cache.get(id)
    if (cached) return cached
    const result = store.load(id)
    const snapshot: SessionSnapshot = !result.ok
      ? { kind: 'error', error: result.error }
      : result.value
        ? { kind: 'ready', session: result.value }
        : { kind: 'missing' }
    cache.set(id, snapshot)
    return snapshot
  }

  /** Grava e notifica. Se o storage falhar, a sessão continua na memória (nada se perde nesta aba). */
  function write(session: Session): boolean {
    const result = store.save(session)
    cache.set(session.id, {
      kind: 'ready',
      session,
      ...(!result.ok && { saveError: result.error }),
    })
    notify()
    return result.ok
  }

  function remove(id: string) {
    store.remove(id)
    cache.set(id, { kind: 'missing' })
    notify()
  }

  function invalidate(id?: string) {
    if (id) cache.delete(id)
    else cache.clear()
    notify()
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  return { read, write, remove, invalidate, subscribe, list, store }

  /** Resumos para o histórico. Mesmo array até a próxima mudança (estável para useSyncExternalStore). */
  function list(): SessionSummary[] {
    summaries ??= store.list()
    return summaries
  }
}

export type SessionRepository = ReturnType<typeof createSessionRepository>

let repository: SessionRepository | null = null

export function getSessionRepository(): SessionRepository {
  if (repository) return repository
  const repo = createSessionRepository(getSessionStore())
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === null) repo.invalidate()
      else if (e.key.startsWith(SESSION_KEY_PREFIX))
        repo.invalidate(e.key.slice(SESSION_KEY_PREFIX.length))
    })
    repository = repo
  }
  return repo
}
