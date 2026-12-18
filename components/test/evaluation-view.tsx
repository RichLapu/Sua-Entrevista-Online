import { t } from '@/lib/i18n'
import { type Evaluation, RUBRIC_CRITERIA, type StarItem } from '@/lib/schemas'
import { cn } from '@/lib/utils/cn'

/**
 * Retorno da IA para uma resposta. Todo texto é renderizado como texto puro
 * (nada de HTML ou markdown vindo do modelo), com quebras de linha preservadas.
 */
export function EvaluationView({
  evaluation,
  compact = false,
}: {
  evaluation: Evaluation
  compact?: boolean
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-baseline gap-3">
        <span
          className={cn(
            'font-display font-semibold text-accent',
            compact ? 'text-3xl' : 'text-4xl',
          )}
        >
          {t.common.score(evaluation.score)}
        </span>
        <span className="text-sm text-ink-2">
          {t.evaluation.outOf}. {evaluation.summary}
        </span>
      </div>

      <dl className="grid max-w-md grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-sm">
        {RUBRIC_CRITERIA.map((key) => (
          <div key={key} className="contents">
            <dt className="text-ink-2">{t.rubric[key]}</dt>
            <dd className="flex items-center gap-1">
              <span className="sr-only">{`${evaluation.rubric[key]} de 5`}</span>
              {Array.from({ length: 5 }, (_, i) => (
                <span
                  key={i}
                  aria-hidden
                  className={cn(
                    'h-2 w-4 rounded-[1px]',
                    i < evaluation.rubric[key] ? 'bg-ink' : 'bg-rule',
                  )}
                />
              ))}
            </dd>
          </div>
        ))}
      </dl>

      {evaluation.strengths.length > 0 && (
        <FeedbackList title={t.evaluation.strengths} items={evaluation.strengths} tone="success" />
      )}
      {evaluation.improvements.length > 0 && (
        <FeedbackList
          title={t.evaluation.improvements}
          items={evaluation.improvements}
          tone="accent"
        />
      )}

      {evaluation.star.length > 0 && <StarBreakdown items={evaluation.star} />}

      <details className="group rounded-lg border border-accent/40 bg-accent-soft/30 open:bg-accent-soft/40">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="flex items-center gap-2 text-sm font-semibold text-accent">
              <span aria-hidden>✦</span>
              {t.evaluation.reference}
            </span>
            <span className="mt-0.5 block text-xs text-ink-2">{t.evaluation.referenceHint}</span>
          </span>
          <span aria-hidden className="text-accent transition-transform group-open:rotate-45">
            +
          </span>
        </summary>
        <p className="border-t border-accent/30 px-4 py-4 text-sm leading-relaxed whitespace-pre-line text-ink">
          {evaluation.referenceAnswer}
        </p>
      </details>

      {evaluation.studyTopics.length > 0 && (
        <div>
          <p className="text-xs font-semibold tracking-[0.08em] text-ink-3 uppercase">
            {t.evaluation.study}
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {evaluation.studyTopics.map((topic) => (
              <li
                key={topic}
                className="rounded-sm border border-rule px-2.5 py-1 text-sm text-ink-2"
              >
                {topic}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

const STATUS_STYLE: Record<StarItem['status'], { icon: string; className: string }> = {
  present: { icon: '✓', className: 'border-success/50 bg-success-soft text-success' },
  partial: { icon: '◐', className: 'border-warning/50 bg-warning-soft text-warning' },
  missing: { icon: '✕', className: 'border-danger/50 bg-danger-soft text-danger' },
}

/** O que a resposta comportamental contou de cada parte do STAR. */
function StarBreakdown({ items }: { items: StarItem[] }) {
  return (
    <section aria-label={t.evaluation.star.title}>
      <p className="text-sm font-semibold">{t.evaluation.star.title}</p>
      <p className="text-xs text-ink-3">{t.evaluation.star.hint}</p>
      <ol className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const style = STATUS_STYLE[item.status]
          return (
            <li key={item.part} className="flex gap-3 rounded-md border border-rule bg-surface p-3">
              <span
                aria-hidden
                className={cn(
                  'grid size-7 shrink-0 place-items-center rounded-full border text-sm font-bold',
                  style.className,
                )}
              >
                {style.icon}
              </span>
              <span className="text-sm">
                <span className="font-semibold">{t.evaluation.star.parts[item.part]}</span>
                <span className="text-ink-3"> · {t.evaluation.star.status[item.status]}</span>
                {item.note && <span className="mt-0.5 block text-ink-2">{item.note}</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function FeedbackList({
  title,
  items,
  tone,
}: {
  title: string
  items: string[]
  tone: 'success' | 'accent'
}) {
  return (
    <div
      className={cn('border-l-[3px] pl-4', tone === 'success' ? 'border-success' : 'border-accent')}
    >
      <p className="text-sm font-semibold">{title}</p>
      <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-sm text-ink-2 marker:text-ink-3">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
