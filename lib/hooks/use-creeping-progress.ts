'use client'

import { useEffect, useState } from 'react'

/**
 * Progresso que anda sempre sem saber o fim: rápido no começo e cada vez mais devagar,
 * sem nunca chegar a 100% (quem termina é a resposta da IA). Com ~12 s chega perto de 60%.
 */
export function useCreepingProgress({ halfLifeMs = 9000, cap = 0.95, tickMs = 250 } = {}) {
  const [progress, setProgress] = useState(0.04)
  useEffect(() => {
    const start = Date.now()
    const id = setInterval(() => {
      const elapsed = Date.now() - start
      setProgress(Math.max(0.04, cap * (1 - Math.pow(0.5, elapsed / halfLifeMs))))
    }, tickMs)
    return () => clearInterval(id)
  }, [halfLifeMs, cap, tickMs])
  return progress
}
