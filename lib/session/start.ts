import type { Session, TestConfig } from '@/lib/schemas'
import { newSessionId } from '@/lib/storage/client'
import { saveLastConfig } from '@/lib/storage/prefs'
import { createRetrySession, createSession } from './machine'
import { getSessionRepository } from './repository'

/**
 * Cria e grava uma sessão nova a partir de uma configuração. Só em eventos do usuário.
 * Devolve o id, ou null se o navegador recusou gravar.
 */
export function startSession(config: TestConfig): string | null {
  const id = newSessionId()
  const ok = getSessionRepository().write(createSession(config, id, new Date().toISOString()))
  if (!ok) return null
  saveLastConfig(config)
  return id
}

/** "Refazer as fracas": nova sessão com as mesmas questões, sem chamar a IA. */
export function startRetrySession(source: Session, questionIds: string[]): string | null {
  const session = createRetrySession(source, questionIds, newSessionId(), new Date().toISOString())
  if (!session) return null
  return getSessionRepository().write(session) ? session.id : null
}
