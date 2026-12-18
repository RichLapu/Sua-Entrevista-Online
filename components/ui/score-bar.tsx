import { cn } from '@/lib/utils/cn'

/** Barra em degradê que cresce ao aparecer. `value` de 0 a `max`. Só visual (aria-hidden). */
export function ScoreBar({
  value,
  max,
  className,
}: {
  value: number
  max: number
  className?: string
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <span aria-hidden className={cn('block h-2 overflow-hidden rounded-full bg-sunken', className)}>
      <span
        className="block h-full animate-grow rounded-full bg-gradient-to-r from-accent/45 to-accent"
        style={{ width: `${pct}%` }}
      />
    </span>
  )
}
