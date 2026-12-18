'use client'

import { useEffect, useState } from 'react'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

const SIZES = {
  sm: { box: 48, stroke: 4, text: 'text-sm' },
  md: { box: 84, stroke: 6, text: 'text-2xl' },
  lg: { box: 168, stroke: 10, text: 'text-5xl' },
} as const

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Número que sobe de 0 até o valor ao aparecer (parado se a pessoa pede menos movimento). */
function useCountUp(target: number, ms = 900) {
  // Só aparece no navegador (telas que leem o localStorage), então pode começar em 0.
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0))
  useEffect(() => {
    if (prefersReducedMotion()) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms)
      setValue(target * (1 - (1 - p) ** 3))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, ms])
  return value
}

/**
 * Nota de 0 a 10 num anel que se preenche. O valor exato fica no texto para leitores de
 * tela; o anel e a contagem são só visuais.
 */
export function ScoreRing({
  score,
  size = 'md',
  className,
}: {
  score: number
  size?: keyof typeof SIZES
  className?: string
}) {
  const { box, stroke, text } = SIZES[size]
  const r = (box - stroke) / 2
  const length = 2 * Math.PI * r
  const shown = useCountUp(score)
  const offset = length * (1 - Math.max(0, Math.min(10, shown)) / 10)
  const low = score < 6

  return (
    <span
      className={cn('relative inline-grid shrink-0 place-items-center', className)}
      style={{ width: box, height: box }}
    >
      <svg
        width={box}
        height={box}
        viewBox={`0 0 ${box} ${box}`}
        aria-hidden
        className="-rotate-90"
      >
        <circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-sunken"
        />
        <circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={offset}
          className={cn(
            low ? 'stroke-accent/70' : 'stroke-accent',
            'drop-shadow-[0_0_8px_var(--glow-strong)] print:drop-shadow-none',
          )}
        />
      </svg>
      <span
        aria-hidden
        className={cn(
          'absolute font-display leading-none font-bold tracking-tight text-ink tabular-nums',
          text,
        )}
      >
        {t.common.score(Math.round(shown * 10) / 10)}
      </span>
      <span className="sr-only">{t.common.score(score)}</span>
    </span>
  )
}
