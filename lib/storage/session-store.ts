import { type Level, type Mode, Session, type SessionStatus } from '@/lib/schemas'
import { sessionScore } from '@/lib/session/results'
import { KEY_PREFIX, type KeyValueStorage, isQuotaError, keysWithPrefix } from './kv'
import { migrate } from './migrations'

export const SESSION_KEY_PREFIX = `${KEY_PREFIX}session:`
export const QUARANTINE_KEY_PREFIX = `${KEY_PREFIX}quarantine:`
/** Limite do histórico local. As sessões mais antigas saem primeiro. */
export const MAX_SESSIONS = 30

export type StoreError = 'unavailable' | 'quota' | 'corrupted' | 'unsupported_version'
export type StoreResult<T> = { ok: true; value: T } | { ok: false; error: StoreError }

export type SessionSummary = {
  id: string
  /** Cargo e nível só faltam numa sessão que ainda está gerando a partir do anúncio. */
  role?: string
  level?: Level
  mode: Mode
  status: SessionStatus
  /** Nota geral de sessões concluídas; null nas demais. */
  score: number | null
  questionCount: number
  createdAt: string
  updatedAt: string
}

export interface SessionStore {
  load(id: string): StoreResult<Session | null>
  save(session: Session): StoreResult<void>
  /** Sessões válidas, da mais recente para a mais antiga. */
  list(): SessionSummary[]
  remove(id: string): void
  /** Remove tudo o que o app guardou neste storage. */
  clearAll(): void
}

export function createSessionStore(storage: KeyValueStorage | null): SessionStore {
  if (!storage) return unavailableStore

  const keyFor = (id: string) => `${SESSION_KEY_PREFIX}${id}`

  function read(key: string): StoreResult<Session | null> {
    const raw = storage!.getItem(key)
    if (raw === null) return { ok: true, value: null }

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      quarantine(key, raw)
      return { ok: false, error: 'corrupted' }
    }

    const migrated = migrate(parsed)
    if (!migrated.ok) {
      if (migrated.reason === 'future_version') return { ok: false, error: 'unsupported_version' }
      quarantine(key, raw)
      return { ok: false, error: 'corrupted' }
    }

    const result = Session.safeParse(migrated.data)
    if (!result.success) {
      quarantine(key, raw)
      return { ok: false, error: 'corrupted' }
    }
    return { ok: true, value: result.data }
  }

  /**
   * Dado inválido não é apagado na hora: vai para uma chave de quarentena, fora do histórico.
   * Assim um bug de validação não destrói o progresso de ninguém sem deixar rastro.
   */
  function quarantine(key: string, raw: string) {
    const id = key.slice(SESSION_KEY_PREFIX.length)
    try {
      storage!.setItem(`${QUARANTINE_KEY_PREFIX}${id}`, raw)
    } catch {
      // Sem espaço nem para a quarentena: descartamos.
    }
    storage!.removeItem(key)
  }

  function summaries(): SessionSummary[] {
    const out: SessionSummary[] = []
    for (const key of keysWithPrefix(storage!, SESSION_KEY_PREFIX)) {
      const result = read(key)
      if (!result.ok || !result.value) continue
      const s = result.value
      out.push({
        id: s.id,
        role: s.config.role,
        level: s.config.level,
        mode: s.config.mode,
        status: s.status,
        score: sessionScore(s),
        questionCount: s.questions.length,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      })
    }
    return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  /** Remove a sessão mais antiga que não seja `keepId`. Retorna false se não havia o que remover. */
  function evictOldest(keepId: string): boolean {
    const victim = summaries()
      .filter((s) => s.id !== keepId)
      .at(-1)
    if (!victim) return false
    storage!.removeItem(keyFor(victim.id))
    return true
  }

  return {
    load: (id) => read(keyFor(id)),

    save(session) {
      const payload = JSON.stringify(Session.parse(session))
      // Em caso de cota cheia, liberamos espaço removendo as sessões mais antigas.
      for (;;) {
        try {
          storage.setItem(keyFor(session.id), payload)
          break
        } catch (error) {
          if (!isQuotaError(error)) return { ok: false, error: 'unavailable' }
          for (const key of keysWithPrefix(storage, QUARANTINE_KEY_PREFIX)) storage.removeItem(key)
          if (!evictOldest(session.id)) return { ok: false, error: 'quota' }
        }
      }
      while (keysWithPrefix(storage, SESSION_KEY_PREFIX).length > MAX_SESSIONS) {
        if (!evictOldest(session.id)) break
      }
      return { ok: true, value: undefined }
    },

    list: summaries,

    remove: (id) => storage.removeItem(keyFor(id)),

    clearAll() {
      for (const key of keysWithPrefix(storage, KEY_PREFIX)) storage.removeItem(key)
    },
  }
}

const unavailableStore: SessionStore = {
  load: () => ({ ok: false, error: 'unavailable' }),
  save: () => ({ ok: false, error: 'unavailable' }),
  list: () => [],
  remove: () => {},
  clearAll: () => {},
}
