'use client'

import { type ChangeEvent, type KeyboardEvent, useId, useRef } from 'react'
import { Button, ButtonLink } from '@/components/ui/button'
import { Textarea } from '@/components/ui/field'
import { EditorBar } from '@/components/ui/code-block'
import { Notice } from '@/components/ui/notice'
import { languageLabel } from '@/lib/code/highlight'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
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
  const codeLanguage = question.type === 'code' ? question.codeLanguage : undefined

  return (
    <div className="flex flex-col gap-8">
      <AnswerBox
        label={t.test.answerLabel}
        hint={question.type === 'behavioral' ? t.test.behavioralHint : t.test.answerHint}
        codeLanguage={codeLanguage}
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
            codeLanguage={codeLanguage}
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
  codeLanguage,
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
  /** Questão de código: a resposta vira um editor no estilo IDE. */
  codeLanguage?: string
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
  const isCode = codeLanguage !== undefined
  // Depois de Esc, o próximo Tab sai do campo (não prende quem navega pelo teclado).
  const tabReleased = useRef(false)

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canSubmit) {
      e.preventDefault()
      onSubmit()
      return
    }
    if (!isCode || locked) return
    if (e.key === 'Escape') {
      tabReleased.current = true
      return
    }
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      if (tabReleased.current) {
        tabReleased.current = false
        return
      }
      e.preventDefault()
      const el = e.currentTarget
      if (el.value.length + 2 > ANSWER_TEXT_MAX) return
      el.setRangeText('  ', el.selectionStart, el.selectionEnd, 'end')
      onChange(el.value)
      return
    }
    tabReleased.current = false
  }
  const hintText = isCode ? `${hint ?? ''} ${t.test.codeAnswerHint}`.trim() : hint
  const textareaProps = {
    id,
    'aria-describedby': hintText ? `${id}-hint` : undefined,
    value,
    readOnly: locked,
    maxLength: ANSWER_TEXT_MAX,
    onChange: (e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value),
    onKeyDown,
    autoFocus: autoFocus && !locked && value === '',
  }
  const needsSettings =
    error && ['invalid_key', 'misconfigured', 'rate_limited'].includes(error.code)

  return (
    <div className="flex flex-col gap-3">
      <div>
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        {hintText && (
          <p id={`${id}-hint`} className="text-sm text-ink-2">
            {hintText}
          </p>
        )}
      </div>
      {isCode ? (
        <div className="overflow-hidden rounded-lg border border-editor-rule bg-editor-bg">
          <EditorBar title={languageLabel(codeLanguage)} />
          <Textarea
            {...textareaProps}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className={cn(
              // `!`: o `cn` só concatena, e estas classes precisam vencer as do campo comum.
              'rounded-none! border-0! bg-editor-bg! font-mono text-sm leading-6 caret-editor-caret [tab-size:4] placeholder:text-editor-gutter! focus-visible:outline-offset-[-3px]',
              locked ? 'text-editor-label!' : 'text-editor-text!',
            )}
          />
        </div>
      ) : (
        <Textarea {...textareaProps} className={locked ? 'bg-paper text-ink-2' : undefined} />
      )}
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
