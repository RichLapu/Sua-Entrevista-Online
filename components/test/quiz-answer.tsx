'use client'

import { Button } from '@/components/ui/button'
import { t } from '@/lib/i18n'
import type { Answer, ItemState, ObjectiveQuestion } from '@/lib/schemas'
import { gradeObjective } from '@/lib/session/selectors'
import { cn } from '@/lib/utils/cn'

type Props = {
  question: ObjectiveQuestion
  item: ItemState
  /** Mostrar correção agora (correção imediata e resposta conferida). */
  revealed: boolean
  canCheck: boolean
  labelledBy: string
  onAnswer: (answer: Answer) => void
  onCheck: () => void
}

type Row = { key: string; label: string; answer: Answer; isCorrect: boolean; selected: boolean }

export function QuizAnswer({
  question,
  item,
  revealed,
  canCheck,
  labelledBy,
  onAnswer,
  onCheck,
}: Props) {
  const rows: Row[] =
    question.type === 'multiple_choice'
      ? question.options.map((o) => ({
          key: o.id,
          label: o.text,
          answer: { kind: 'choice', optionId: o.id },
          isCorrect: o.id === question.correctOptionId,
          selected: item.answer?.kind === 'choice' && item.answer.optionId === o.id,
        }))
      : ([true, false] as const).map((value) => ({
          key: String(value),
          label: value ? t.test.trueLabel : t.test.falseLabel,
          answer: { kind: 'boolean', value },
          isCorrect: value === question.correctAnswer,
          selected: item.answer?.kind === 'boolean' && item.answer.value === value,
        }))

  const correct = revealed ? gradeObjective(question, item.answer) : null
  const name = `answer-${question.id}`

  return (
    <div className="flex flex-col gap-5">
      <fieldset aria-labelledby={labelledBy} disabled={revealed}>
        <ul className="flex flex-col gap-2">
          {rows.map((row, i) => {
            const state = !revealed
              ? 'idle'
              : row.isCorrect
                ? 'correct'
                : row.selected
                  ? 'wrong'
                  : 'idle'
            return (
              <li key={row.key}>
                <label
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition-colors',
                    'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
                    state === 'idle' &&
                      !row.selected &&
                      'border-rule bg-surface hover:border-rule-strong',
                    state === 'idle' && row.selected && 'border-ink bg-surface',
                    state === 'correct' && 'border-success bg-success-soft',
                    state === 'wrong' && 'border-danger bg-danger-soft',
                    revealed && 'cursor-default',
                  )}
                >
                  <input
                    type="radio"
                    name={name}
                    checked={row.selected}
                    onChange={() => onAnswer(row.answer)}
                    className="accent-accent focus-visible:outline-none"
                  />
                  {question.type === 'multiple_choice' && (
                    <span aria-hidden className="font-mono text-xs text-ink-3">
                      {String.fromCharCode(65 + i)}
                    </span>
                  )}
                  <span className="flex-1">{row.label}</span>
                  {state === 'correct' && (
                    <span className="text-xs font-semibold text-success">
                      {t.test.correctAnswer}
                    </span>
                  )}
                  {state === 'wrong' && (
                    <span className="text-xs font-semibold text-danger">{t.test.yourAnswer}</span>
                  )}
                </label>
              </li>
            )
          })}
        </ul>
      </fieldset>

      {canCheck && (
        <div>
          <Button variant="secondary" onClick={onCheck}>
            {t.test.check}
          </Button>
        </div>
      )}

      {revealed && (
        <div
          role="status"
          className={cn(
            'animate-enter border-l-[3px] pl-4',
            correct ? 'border-success' : 'border-danger',
          )}
        >
          <p className={cn('text-sm font-semibold', correct ? 'text-success' : 'text-danger')}>
            {correct ? t.test.correct : t.test.incorrect}
          </p>
          <p className="mt-1 text-sm whitespace-pre-line text-ink-2">
            <span className="font-semibold text-ink">{t.test.explanation}: </span>
            {question.explanation}
          </p>
        </div>
      )}
    </div>
  )
}
