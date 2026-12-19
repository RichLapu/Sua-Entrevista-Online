'use client'

import { useEffect, useState } from 'react'
import type { SessionStatus } from '@/lib/schemas'

/** Tempo para a tela de espera fechar a barra e marcar as etapas que faltam. */
export const FINISH_MS = 1100

/**
 * Quando a geração termina enquanto a pessoa olha a espera, segura a tela por um instante
 * para ela fechar as etapas e a barra, em vez de trocar de repente. Recarregar um teste já
 * pronto não espera nada; erro aparece na hora.
 */
export function useGenerationFinish(status: SessionStatus): boolean {
  const [prev, setPrev] = useState(status)
  const [finishing, setFinishing] = useState(false)

  if (prev !== status) {
    setPrev(status)
    if (prev === 'generating' && status !== 'error') setFinishing(true)
  }

  useEffect(() => {
    if (!finishing) return
    const id = setTimeout(() => setFinishing(false), FINISH_MS)
    return () => clearTimeout(id)
  }, [finishing])

  return finishing
}
