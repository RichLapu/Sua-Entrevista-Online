'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

type Option<T extends string> = { value: T; label: ReactNode; hint?: ReactNode }

/**
 * Lista de opções com rádio nativo: setas do teclado, leitor de tela e formulário
 * funcionam sem JavaScript extra. Visual de linhas separadas por filetes.
 */
export function ChoiceList<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  columns = 1,
}: {
  name: string
  legend: ReactNode
  options: Option<T>[]
  value: T | null
  onChange: (value: T) => void
  columns?: 1 | 2
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold">{legend}</legend>
      <div
        className={cn(
          'overflow-hidden rounded-lg border border-rule bg-surface',
          columns === 2 ? 'grid sm:grid-cols-2' : 'flex flex-col',
          'divide-y divide-rule',
          columns === 2 && 'sm:divide-x sm:divide-y-0',
        )}
      >
        {options.map((o) => (
          <label
            key={o.value}
            className="flex cursor-pointer items-start gap-3 px-4 py-3.5 transition-colors hover:bg-paper has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="mt-1.5 accent-accent focus-visible:outline-none"
            />
            <span>
              <span className="block font-semibold">{o.label}</span>
              {o.hint && <span className="block text-sm text-ink-2">{o.hint}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Opções curtas lado a lado (dificuldade, foco...). */
export function Segmented<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string
  legend: ReactNode
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="inline-flex flex-wrap rounded-md border border-rule-strong bg-surface p-0.5">
        {options.map((o) => (
          <label
            key={o.value}
            className="cursor-pointer rounded-sm px-3 py-1.5 text-sm text-ink-2 transition-colors hover:text-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
