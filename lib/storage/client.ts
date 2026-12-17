import { browserStorage } from './kv'
import { type SessionStore, createSessionStore } from './session-store'

let store: SessionStore | null = null

/** Store do navegador, criado sob demanda (no servidor, devolve um store indisponível). */
export function getSessionStore(): SessionStore {
  if (typeof window === 'undefined') return createSessionStore(null)
  store ??= createSessionStore(browserStorage('local'))
  return store
}

/** Gera ids só em eventos do usuário, nunca durante a renderização. */
export function newSessionId(): string {
  return crypto.randomUUID()
}
