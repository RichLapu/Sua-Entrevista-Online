'use client'

import { type KeyboardEvent, useId } from 'react'
import { Button, ButtonLink } from '@/components/ui/button'
import { Textarea } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { t } from '@/lib/i18n'
import {
  ANSWER_TEXT_MAX,
  type AppError,
  type ItemState,
  type OpenEndedQuestion,
  isAnswered,
} from '@/lib/schemas'
import { EvaluationView } from './evaluation-view'

type Props = {
  question: OpenEndedQuestion
  item: ItemState
  /** Qual avaliação desta questão está em andamento, se alguma. */
  pending: 'answer' | 'followUp' | null
  busy: boolean
  onAnswer: (text: string) => void
  onAnswerFollowUp: (text: string) => void
  onSubmit: (target: 'answer' | 'followUp') => void
}

export function InterviewAnswer({
  question,
  item,
  pending,
  busy,
  onAnswer,
  onAnswerFollowUp,
  onSubmit,
}: Props) {
  const text = item.answer?.kind === 'text' ? item.answer.text : ''
  const followUp = item.followUp
  const followUpText = followUp?.answer?.kind === 'text' ? followUp.answer.text : ''

  return (
    <div className="flex flex-col gap-8">
      <AnswerBox
        label={t.test.answerLabel}
        hint={question.type === 'behavioral' ? t.test.behavioralHint : t.test.answerHint}
        value={text}
        locked={Boolean(item.evaluation) || pending === 'answer'}
        canSubmit={!item.evaluation && isAnswered(item.answer) && !busy}
        evaluating={pending === 'answer'}
        error={item.evaluationError}
        onChange={onAnswer}
        onSubmit={() => onSubmit('answer')}
        autoFocus
      />

      {item.evaluation && (
        <section className="animate-enter rounded-lg border border-rule bg-surface p-5 sm:p-6">
          <EvaluationView evaluation={item.evaluation} />
        </section>
      )}

      {followUp && (
        <section className="animate-enter flex flex-col gap-5 border-l-[3px] border-accent pl-5">
          <div>
            <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">
              {t.test.followUpTitle}
            </p>
            <p className="mt-2 font-display text-lg leading-snug whitespace-pre-line">
              {followUp.prompt}
            </p>
            <p className="mt-1 text-sm text-ink-2">{t.test.followUpHint}</p>
          </div>
          <AnswerBox
            label={t.test.answerLabel}
            value={followUpText}
            locked={Boolean(followUp.evaluation) || pending === 'followUp'}
            canSubmit={!followUp.evaluation && isAnswered(followUp.answer) && !busy}
            evaluating={pending === 'followUp'}
            error={followUp.evaluationError}
            onChange={onAnswerFollowUp}
            onSubmit={() => onSubmit('followUp')}
          />
          {followUp.evaluation && (
            <div className="rounded-lg border border-rule bg-surface p-5">
              <EvaluationView evaluation={followUp.evaluation} compact />
            </div>
          )}
        </section>
      )}
    </div>
  )
}

function AnswerBox({
  label,
  hint,
  value,
  locked,
  canSubmit,
  evaluating,
  error,
  onChange,
  onSubmit,
  autoFocus,
}: {
  label: string
  hint?: string
  value: string
  locked: boolean
  canSubmit: boolean
  evaluating: boolean
  error?: AppError
  onChange: (text: string) => void
  onSubmit: () => void
  autoFocus?: boolean
}) {
  const id = useId()
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canSubmit) {
      e.preventDefault()
      onSubmit()
    }
  }
  const needsSettings =
    error && ['invalid_key', 'misconfigured', 'rate_limited'].includes(error.code)

  return (
    <div className="flex flex-col gap-3">
      <div>
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-sm text-ink-2">
            {hint}
          </p>
        )}
      </div>
      <Textarea
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={value}
        readOnly={locked}
        maxLength={ANSWER_TEXT_MAX}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        autoFocus={autoFocus && !locked && value === ''}
        className={locked ? 'bg-paper text-ink-2' : undefined}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-3">
        <span>
          {t.test.savedLocally} · {t.test.chars(value.length, ANSWER_TEXT_MAX)}
        </span>
        {!locked && <span className="hidden sm:inline">{t.test.submitHint}</span>}
      </div>

      {evaluating ? (
        <p className="flex items-center gap-3 text-sm text-ink-2">
          <span className="relative flex size-2.5" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
          </span>
          {t.test.evaluating}
        </p>
      ) : (
        !locked && (
          <div>
            <Button onClick={onSubmit} disabled={!canSubmit}>
              {t.test.submit}
            </Button>
          </div>
        )
      )}

      {error && !evaluating && (
        <Notice
          tone="danger"
          title={t.test.evaluationFailed}
          action={
            <div className="flex flex-wrap gap-3">
              {error.retryable && (
                <Button variant="secondary" onClick={onSubmit} disabled={!canSubmit}>
                  {t.common.retry}
                </Button>
              )}
              {needsSettings && (
                <ButtonLink href="/settings" variant="quiet">
                  {t.common.goToSettings}
                </ButtonLink>
              )}
            </div>
          }
        >
          {error.message}
        </Notice>
      )}
    </div>
  )
}
