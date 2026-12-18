'use client'

import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { appError, requestEvaluation, requestGeneration } from '@/lib/ai/client'
import { type SessionEvent, transition } from '@/lib/session/machine'
import { LOADING, type SessionSnapshot, getSessionRepository } from '@/lib/session/repository'
import { evaluationInput } from '@/lib/session/selectors'

/** Evento sem `now`: o hook carimba a hora no momento do dispatch. */
type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never
export type SessionAction = DistributiveOmit<SessionEvent, 'now'>

/**
 * Liga a máquina de estados ao storage e às rotas de IA.
 *
 * - Lê a sessão do repositório (localStorage) via useSyncExternalStore.
 * - Cada ação passa pelo reducer puro e é salva na hora (autosave).
 * - Quando a sessão está em "generating" ou "evaluating", dispara a chamada correspondente.
 *   Isso também cobre recarregar a página no meio de uma chamada: ela é refeita.
 */
export function useTestSession(id: string) {
  const repo = getSessionRepository()
  const snapshot = useSyncExternalStore<SessionSnapshot>(
    repo.subscribe,
    () => repo.read(id),
    () => LOADING,
  )

  const dispatch = useCallback(
    (action: SessionAction) => {
      const current = repo.read(id)
      if (current.kind !== 'ready') return
      const next = transition(current.session, {
        ...action,
        now: new Date().toISOString(),
      } as SessionEvent)
      if (next !== current.session) repo.write(next)
    },
    [repo, id],
  )

  const session = snapshot.kind === 'ready' ? snapshot.session : null
  // Chave do trabalho pendente: o efeito só roda de novo quando ela muda.
  const pendingKey = session
    ? session.status === 'generating'
      ? 'generate'
      : session.status === 'evaluating' && session.pending
        ? `evaluate:${session.pending.questionId}:${session.pending.target}`
        : null
    : null

  useEffect(() => {
    if (!pendingKey) return
    const current = repo.read(id)
    if (current.kind !== 'ready') return
    const s = current.session
    const controller = new AbortController()
    const { signal } = controller

    if (pendingKey === 'generate') {
      void requestGeneration(s.config, { signal }).then((result) => {
        if (signal.aborted) return
        dispatch(
          result.ok
            ? {
                type: 'GENERATION_SUCCEEDED',
                questions: result.data.questions,
                profile: result.data.profile,
              }
            : { type: 'GENERATION_FAILED', error: result.error },
        )
      })
    } else {
      const input = evaluationInput(s)
      if (!input) {
        dispatch({ type: 'EVALUATION_FAILED', error: appError('bad_request') })
      } else {
        void requestEvaluation(input, { signal }).then((result) => {
          if (signal.aborted) return
          dispatch(
            result.ok
              ? { type: 'EVALUATION_SUCCEEDED', evaluation: result.data }
              : { type: 'EVALUATION_FAILED', error: result.error },
          )
        })
      }
    }
    // Rota escondida ou desmontada: cancela e ignora o resultado; ao voltar, refaz.
    return () => controller.abort()
  }, [pendingKey, repo, id, dispatch])

  return { snapshot, session, dispatch }
}
