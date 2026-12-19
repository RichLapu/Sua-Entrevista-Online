'use client'

import { useEffect, useState } from 'react'
import { useCreepingProgress } from '@/lib/hooks/use-creeping-progress'
import { t } from '@/lib/i18n'
import type { TestSetup } from '@/lib/schemas'
import { cn } from '@/lib/utils/cn'

const STEP_MS = 2600

/** Espera da geração: mensagem específica da vaga e etapas que avançam (sem fingir porcentagem). */
export function GeneratingView({ config }: { config: TestSetup }) {
  // Sem cargo ou nível, a IA ainda vai lê-los no anúncio: a mensagem diz isso.
  const fromPosting = !config.role || !config.level
  const steps = fromPosting ? t.test.generatingStepsFromPosting : t.test.generatingSteps
  const [step, setStep] = useState(0)
  const progress = useCreepingProgress()

  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), STEP_MS)
    return () => clearInterval(id)
  }, [steps.length])

  return (
    <div className="mx-auto max-w-prose px-5 py-16 sm:px-8 lg:py-24" aria-busy>
      {/* Brasa respirando: só visual. */}
      <div aria-hidden className="relative mb-10 size-16">
        <span className="absolute inset-0 animate-breathe rounded-full bg-[radial-gradient(circle,var(--glow-strong),transparent_70%)]" />
        <span className="absolute inset-5 rounded-full bg-accent shadow-[0_0_24px_var(--glow-strong)]" />
      </div>
      <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">
        {t.modes[config.mode].label} · {t.history.questions(config.questionCount)}
      </p>
      <h1 className="mt-3 font-display text-3xl leading-tight font-bold sm:text-4xl" role="status">
        {config.role && config.level
          ? t.test.generating(config.role, t.levels[config.level].label)
          : t.test.generatingFromPosting}
      </h1>
      {/* Anda sempre (devagar, sem chegar ao fim) e tem um brilho correndo: mostra que está trabalhando. */}
      <div aria-hidden className="relative mt-8 h-1.5 overflow-hidden rounded-full bg-sunken">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent/40 to-accent shadow-[0_0_12px_var(--glow-strong)] transition-[width] duration-300 ease-linear"
          style={{ width: `${progress * 100}%` }}
        />
        <div className="absolute inset-y-0 left-0 w-1/4 animate-shimmer bg-gradient-to-r from-transparent via-white/35 to-transparent motion-reduce:hidden" />
      </div>
      <ol className="mt-8 flex flex-col gap-4">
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
                'grid size-6 shrink-0 place-items-center rounded-full border text-xs transition-colors duration-500',
                i < step
                  ? 'border-accent bg-accent text-on-accent'
                  : i === step
                    ? 'border-accent text-accent'
                    : 'border-rule text-ink-3',
              )}
            >
              {i < step ? (
                '✓'
              ) : i === step ? (
                <span className="size-2 animate-ping rounded-full bg-accent" />
              ) : (
                i + 1
              )}
            </span>
            {label}
          </li>
        ))}
      </ol>
    </div>
  )
}
