'use client'

import { type ChangeEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import { Button, ButtonLink } from '@/components/ui/button'
import { Textarea } from '@/components/ui/field'
import { CodeEditor } from '@/components/ui/code-editor'
import { Notice } from '@/components/ui/notice'
import { t } from '@/lib/i18n'
import {
  ANSWER_TEXT_MAX,
  type AppError,
  type ItemState,
  type Language,
  type OpenEndedQuestion,
  isAnswered,
} from '@/lib/schemas'
import { SPEECH_LANG, speechMetrics } from '@/lib/speech/metrics'
import { useDictation } from '@/lib/speech/use-dictation'
import { cn } from '@/lib/utils/cn'
import { EvaluationView } from './evaluation-view'

type Props = {
  question: OpenEndedQuestion
  item: ItemState
  /** Idioma do teste: guia o reconhecimento de voz e a lista de vícios. */
  language: Language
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
  language,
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
        language={language}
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
            language={language}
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
  language,
  value,
  locked,
  canSubmit,
  evaluating,
  error,
  onChange,
  onSubmit,
  autoFocus,
}: {
  language: Language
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

  // Ditado: cada trecho reconhecido entra no fim da resposta. Guardamos só o texto ditado
  // para as métricas de fala, que não devem contar o que foi digitado.
  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  })
  const [dictated, setDictated] = useState('')
  const dictation = useDictation({
    lang: SPEECH_LANG[language],
    onFinal: (piece) => {
      const current = valueRef.current.replace(/\s+$/, '')
      const sentence = current ? piece : piece.charAt(0).toLocaleUpperCase() + piece.slice(1)
      const next = (current ? `${current} ${sentence}` : sentence).slice(0, ANSWER_TEXT_MAX)
      valueRef.current = next
      onChange(next)
      setDictated((d) => `${d} ${piece}`)
    },
  })
  const { listening, stop: stopDictation } = dictation
  useEffect(() => {
    if (locked && listening) stopDictation()
  }, [locked, listening, stopDictation])
  const canDictate = !isCode && dictation.supported
  const metrics =
    dictated.trim() && dictation.seconds >= 3
      ? speechMetrics(dictated, dictation.seconds, language)
      : null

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
        <CodeEditor {...textareaProps} language={codeLanguage} />
      ) : (
        <Textarea {...textareaProps} className={locked ? 'bg-paper text-ink-2' : undefined} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-3">
        <span>
          {t.test.savedLocally} · {t.test.chars(value.length, ANSWER_TEXT_MAX)}
        </span>
        {!locked && <span className="hidden sm:inline">{t.test.submitHint}</span>}
      </div>

      {canDictate && !locked && (
        <VoiceControls
          listening={dictation.listening}
          seconds={dictation.seconds}
          interim={dictation.interim}
          onStart={dictation.start}
          onStop={dictation.stop}
        />
      )}
      {dictation.error && <Notice tone="warning" title={t.test.voice.errors[dictation.error]} />}
      {metrics && !dictation.listening && <SpeechSummary metrics={metrics} />}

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

function formatTime(seconds: number) {
  const s = Math.floor(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function MicIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden
    >
      <rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5" />
      <path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2" strokeLinecap="round" />
    </svg>
  )
}

function VoiceControls({
  listening,
  seconds,
  interim,
  onStart,
  onStop,
}: {
  listening: boolean
  seconds: number
  interim: string
  onStart: () => void
  onStop: () => void
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-md border p-3 transition-colors',
        listening ? 'border-accent/60 bg-accent-soft/30' : 'border-rule bg-surface/60',
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant={listening ? 'primary' : 'secondary'}
          aria-pressed={listening}
          onClick={listening ? onStop : onStart}
        >
          {listening ? (
            <span aria-hidden className="size-2.5 rounded-sm bg-current" />
          ) : (
            <MicIcon />
          )}
          {listening ? t.test.voice.stop : t.test.voice.start}
        </Button>
        {listening && (
          <span className="flex items-center gap-2 text-sm text-ink-2">
            <span className="relative flex size-2.5" aria-hidden>
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-danger opacity-70" />
              <span className="relative inline-flex size-2.5 rounded-full bg-danger" />
            </span>
            {t.test.voice.listening} · <span className="tabular-nums">{formatTime(seconds)}</span>
          </span>
        )}
      </div>
      {listening && interim && <p className="text-sm text-ink-3 italic">{interim}…</p>}
      <p className="text-xs text-ink-3">{t.test.voice.privacy}</p>
    </div>
  )
}

function SpeechSummary({ metrics }: { metrics: ReturnType<typeof speechMetrics> }) {
  const paceTone = metrics.pace === 'good' ? 'text-success' : 'text-warning'
  return (
    <section
      aria-label={t.test.voice.metricsTitle}
      className="animate-enter rounded-md border border-rule bg-surface p-4"
    >
      <p className="flex items-center gap-2 text-sm font-semibold">
        <MicIcon />
        {t.test.voice.metricsTitle}
      </p>
      <p className="text-xs text-ink-3">{t.test.voice.metricsHint}</p>
      <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-ink-3">{t.test.voice.time}</dt>
          <dd className="font-display text-xl font-bold tabular-nums">
            {formatTime(metrics.seconds)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-3">{t.test.voice.pace}</dt>
          <dd className="font-display text-xl font-bold tabular-nums">
            {metrics.wordsPerMinute}{' '}
            <span className="font-sans text-xs font-normal text-ink-3">{t.test.voice.wpmUnit}</span>
          </dd>
          <dd className={cn('text-xs', paceTone)}>{t.test.voice.paceLabel[metrics.pace]}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-3">{t.test.voice.fillers}</dt>
          {metrics.fillers.length === 0 ? (
            <dd className="text-success">{t.test.voice.noFillers}</dd>
          ) : (
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {metrics.fillers.slice(0, 5).map((f) => (
                <span
                  key={f.word}
                  className="rounded-sm bg-warning-soft px-2 py-0.5 text-xs text-warning"
                >
                  “{f.word}” ×{f.count}
                </span>
              ))}
            </dd>
          )}
        </div>
      </dl>
    </section>
  )
}
