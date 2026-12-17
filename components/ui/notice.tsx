import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

type Tone = 'neutral' | 'success' | 'warning' | 'danger'

const tones: Record<Tone, string> = {
  neutral: 'border-rule-strong bg-surface',
  success: 'border-success bg-success-soft',
  warning: 'border-warning bg-warning-soft',
  danger: 'border-danger bg-danger-soft',
}

const titleTones: Record<Tone, string> = {
  neutral: 'text-ink',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}

/**
 * Aviso com filete lateral, como nota na margem. O tom nunca é a única pista:
 * o título sempre diz o que aconteceu.
 */
export function Notice({
  tone = 'neutral',
  title,
  children,
  action,
  role,
}: {
  tone?: Tone
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  role?: 'status' | 'alert'
}) {
  return (
    <div role={role} className={cn('rounded-r-md border-l-[3px] px-4 py-3', tones[tone])}>
      <p className={cn('text-sm font-semibold', titleTones[tone])}>{title}</p>
      {children && <div className="mt-1 text-sm text-ink-2">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
