'use client'

import { useEffect, useState } from 'react'
import { t } from '@/lib/i18n'
import type { TestConfig } from '@/lib/schemas'
import { cn } from '@/lib/utils/cn'

const STEP_MS = 2600

/** Espera da geração: mensagem específica da vaga e etapas que avançam (sem fingir porcentagem). */
export function GeneratingView({ config }: { config: TestConfig }) {
  const steps = t.test.generatingSteps
  const [step, setStep] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), STEP_MS)
    return () => clearInterval(id)
  }, [steps.length])

  return (
    <div className="mx-auto max-w-prose px-5 py-16 sm:px-8 lg:py-24" aria-busy>
      <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">
        {t.modes[config.mode].label} · {t.history.questions(config.questionCount)}
      </p>
      <h1 className="mt-3 font-display text-3xl leading-tight font-medium" role="status">
        {t.test.generating(config.role, t.levels[config.level].label)}
      </h1>
      <ol className="mt-10 flex flex-col gap-4">
        {steps.map((label, i) => (
          <li
            key={label}
            className={cn(
              'flex items-center gap-3 text-sm transition-colors duration-500',
              i < step ? 'text-ink-2' : i === step ? 'text-ink' : 'text-ink-3',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'h-px w-6 transition-all duration-500',
                i < step ? 'bg-ink-2' : i === step ? 'w-10 bg-accent' : 'bg-rule',
              )}
            />
            {label}
          </li>
        ))}
      </ol>
    </div>
  )
}
