import { cn } from '@/lib/utils/cn'

export type TickState = 'answered' | 'skipped' | 'empty'

/** Progresso discreto: um traço por questão, sem porcentagem gritando. */
export function ProgressTicks({
  states,
  current,
  label,
}: {
  states: TickState[]
  current: number
  label: string
}) {
  return (
    <div className="flex items-center gap-1" role="img" aria-label={label}>
      {states.map((state, i) => (
        <span
          key={i}
          className={cn(
            'h-1 flex-1 rounded-full transition-colors',
            state === 'answered' && 'bg-ink',
            state === 'skipped' && 'bg-rule-strong',
            state === 'empty' && 'bg-rule',
            i === current && 'outline-2 outline-offset-2 outline-accent',
          )}
        />
      ))}
    </div>
  )
}
