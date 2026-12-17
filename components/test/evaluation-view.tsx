import { t } from '@/lib/i18n'
import { type Evaluation, RUBRIC_CRITERIA } from '@/lib/schemas'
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

      <details className="group rounded-md border border-rule bg-paper">
        <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold">
          {t.evaluation.reference}
        </summary>
        <p className="border-t border-rule px-4 py-3 text-sm whitespace-pre-line text-ink-2">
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
