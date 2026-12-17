'use client'

import { useEffect, useState } from 'react'
import { t } from '@/lib/i18n'

/**
 * Timer opcional e nunca ansiogênico: conta o tempo sugerido, pode ser escondido
 * e, quando acaba, só avisa com calma. Nada é cortado.
 */
export function Timer({ startedAt, minutes }: { startedAt: string; minutes: number }) {
  const [now, setNow] = useState<number | null>(null)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const interval = setInterval(tick, 1000)
    return () => {
      clearTimeout(first)
      clearInterval(interval)
    }
  }, [])

  if (now === null) return null
  const left = Math.max(0, Date.parse(startedAt) + minutes * 60_000 - now)
  const mm = Math.floor(left / 60_000)
  const ss = Math.floor((left % 60_000) / 1000)
  const mmss = `${mm}:${String(ss).padStart(2, '0')}`

  return (
    <div className="flex items-center gap-2 text-sm text-ink-2">
      {!hidden && (
        // Sem aria-live: anunciar a cada segundo seria barulho para leitores de tela.
        <span className="tabular-nums">
          {left === 0 ? t.test.timerOver : t.test.timerLeft(mmss)}
        </span>
      )}
      <button
        type="button"
        onClick={() => setHidden((h) => !h)}
        className="text-xs text-ink-3 underline-offset-4 hover:text-ink hover:underline"
      >
        {hidden ? t.test.showTimer : t.test.hideTimer}
      </button>
    </div>
  )
}
