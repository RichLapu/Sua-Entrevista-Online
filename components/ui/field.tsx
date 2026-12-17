import { type ComponentProps, type ReactNode, useId } from 'react'
import { cn } from '@/lib/utils/cn'

const control =
  'w-full rounded-md border border-rule-strong bg-surface px-3.5 text-ink placeholder:text-ink-3 transition-colors hover:border-ink-2 focus-visible:border-accent focus-visible:outline-offset-0 aria-invalid:border-danger'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(control, 'h-12', className)} {...props} />
}

/** Área de resposta: medida de linha confortável e altura que acompanha o texto. */
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(
        control,
        'field-sizing-content min-h-40 resize-y py-3 leading-relaxed',
        className,
      )}
      {...props}
    />
  )
}

type FieldProps = {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode
}

/** Rótulo, dica e erro ligados ao controle por id, para leitores de tela. */
export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="-mt-1 text-sm text-ink-2">
          {hint}
        </p>
      )}
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
