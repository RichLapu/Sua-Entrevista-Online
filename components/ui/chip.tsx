import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils/cn'

type ChipProps = ComponentProps<'button'> & { selected?: boolean }

/** Sugestão clicável (ex.: vagas populares). Com `selected`, vira um botão de alternância. */
export function Chip({ selected, className, type = 'button', ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        'inline-flex h-8 items-center rounded-sm border px-3 text-sm transition-colors',
        selected
          ? 'border-accent bg-accent-soft text-ink'
          : 'border-rule bg-transparent text-ink-2 hover:border-rule-strong hover:text-ink',
        className,
      )}
      {...props}
    />
  )
}
