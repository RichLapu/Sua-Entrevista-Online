'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Button, ButtonLink } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { ProgressTicks, type TickState } from '@/components/ui/progress-ticks'
import { CodeBlock } from '@/components/ui/code-block'
import { type SessionAction, useTestSession } from '@/lib/hooks/use-test-session'
import { t } from '@/lib/i18n'
import { levelLabel, roleLabel } from '@/lib/i18n/profile'
import { type Session, isAnswered, isObjective } from '@/lib/schemas'
import { canFinish } from '@/lib/session/machine'
import { saveLastConfig } from '@/lib/storage/prefs'
import { cn } from '@/lib/utils/cn'
import { GeneratingView } from './generating-view'
import { useGenerationFinish } from '@/lib/hooks/use-generation-finish'
import { InterviewAnswer } from './interview-answer'
import { QuizAnswer } from './quiz-answer'
import { StateMessage } from './state-message'
import { Timer } from './timer'

const KEY_ERRORS = ['invalid_key', 'misconfigured', 'rate_limited']

export function TestRunner() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const { snapshot, session, dispatch } = useTestSession(sessionId)
  const finishing = useGenerationFinish(session?.status ?? 'generating')

  if (snapshot.kind === 'loading') return <RunnerSkeleton />
  if (snapshot.kind === 'missing')
    return <StateMessage title={t.test.missingTitle} body={t.test.missingBody} />
  if (snapshot.kind === 'error' || !session)
    return <StateMessage title={t.test.storageErrorTitle} body={t.test.storageErrorBody} />

  return (
    <>
      {snapshot.saveError && (
        <div className="mx-auto max-w-prose px-5 pt-6 sm:px-8">
          <Notice tone="warning" title={t.common.saveFailed} />
        </div>
      )}
      {session.status === 'generating' || finishing ? (
        <GeneratingView config={session.config} done={finishing} />
      ) : session.status === 'error' ? (
        <GenerationError session={session} onRetry={() => dispatch({ type: 'RETRY_GENERATION' })} />
      ) : session.status === 'completed' ? (
        <CompletedRedirect id={session.id} />
      ) : (
        <QuestionScreen session={session} dispatch={dispatch} />
      )}
    </>
  )
}

function RunnerSkeleton() {
  return (
    <div aria-busy className="mx-auto flex max-w-prose flex-col gap-6 px-5 py-12 sm:px-8">
      <span className="sr-only">{t.common.loading}</span>
      <div className="h-1 animate-pulse rounded-full bg-sunken" />
      <div className="h-8 w-3/4 animate-pulse rounded-md bg-sunken" />
      <div className="h-40 animate-pulse rounded-lg bg-sunken" />
    </div>
  )
}

function GenerationError({ session, onRetry }: { session: Session; onRetry: () => void }) {
  const router = useRouter()
  const error = session.error
  const adjust = () => {
    saveLastConfig(session.config)
    router.push('/setup')
  }
  return (
    <div className="mx-auto max-w-prose px-5 py-16 sm:px-8">
      <Notice
        tone="danger"
        role="alert"
        title={t.test.generationFailed}
        action={
          <div className="flex flex-wrap gap-3">
            {error?.code === 'needs_clarification' ? (
              <Button onClick={adjust}>{t.test.adjustRole}</Button>
            ) : (
              <>
                {(error?.retryable ?? true) && <Button onClick={onRetry}>{t.common.retry}</Button>}
                <Button variant="secondary" onClick={adjust}>
                  {t.test.adjustConfig}
                </Button>
              </>
            )}
            {error && KEY_ERRORS.includes(error.code) && (
              <ButtonLink href="/settings" variant="quiet">
                {t.common.goToSettings}
              </ButtonLink>
            )}
          </div>
        }
      >
        {error?.message ?? t.errors.server}
      </Notice>
    </div>
  )
}

function CompletedRedirect({ id }: { id: string }) {
  const router = useRouter()
  useEffect(() => {
    router.replace(`/results/${id}`)
  }, [router, id])
  return (
    <div className="mx-auto max-w-prose px-5 py-16 sm:px-8" role="status">
      <p className="text-ink-2">{t.test.redirecting}</p>
      <Link
        href={`/results/${id}`}
        className="mt-3 inline-block text-accent underline underline-offset-4"
      >
        {t.test.seeResults}
      </Link>
    </div>
  )
}

type Confirm = null | { kind: 'unanswered'; count: number } | { kind: 'unsent'; indexes: number[] }

function QuestionScreen({
  session,
  dispatch,
}: {
  session: Session
  dispatch: (a: SessionAction) => void
}) {
  const router = useRouter()
  const { questions, items, currentIndex, config } = session
  const question = questions[currentIndex]
  const total = questions.length
  const evaluating = session.status === 'evaluating'
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [confirm, setConfirm] = useState<Confirm>(null)

  // Anúncios para leitores de tela, derivados da mudança de status (sem efeito).
  const [prevStatus, setPrevStatus] = useState(session.status)
  const [announcement, setAnnouncement] = useState('')
  if (prevStatus !== session.status) {
    setPrevStatus(session.status)
    setAnnouncement(
      session.status === 'evaluating'
        ? t.test.evaluating
        : prevStatus === 'evaluating'
          ? t.test.evaluationReady
          : '',
    )
  }

  // Ao trocar de questão, o foco vai para o enunciado (não no primeiro carregamento).
  const firstIndex = useRef(currentIndex)
  useEffect(() => {
    if (currentIndex === firstIndex.current) return
    firstIndex.current = -1
    headingRef.current?.focus()
  }, [currentIndex])

  const goTo = (index: number) => {
    setConfirm(null)
    dispatch({ type: 'GO_TO', index })
  }

  // Atalhos [ e ]: fora de campos de texto, para não atrapalhar a digitação.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest('textarea, input:not([type=radio]):not([type=checkbox]), [contenteditable]'))
        return
      if (e.key === ']') dispatch({ type: 'GO_TO', index: currentIndex + 1 })
      else if (e.key === '[') dispatch({ type: 'GO_TO', index: currentIndex - 1 })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dispatch, currentIndex])

  if (!question) return <RunnerSkeleton />
  const item = items[question.id] ?? { skipped: false }
  const objective = isObjective(question)
  const locked = Boolean(item.evaluation) || (objective && Boolean(item.submittedAt))
  const answered = isAnswered(item.answer)
  const isLast = currentIndex === total - 1
  const headingId = `q-${question.id}`

  const ticks: TickState[] = questions.map((q) => {
    const it = items[q.id]
    return isAnswered(it?.answer) ? 'answered' : it?.skipped ? 'skipped' : 'empty'
  })
  const answeredCount = ticks.filter((x) => x === 'answered').length
  const skippedCount = ticks.filter((x) => x === 'skipped').length

  const finish = (force = false) => {
    if (!canFinish(session)) {
      const indexes = questions.flatMap((q, i) => {
        const it = items[q.id]
        const pendingMain = isAnswered(it?.answer) && !it?.evaluation
        const pendingFollow =
          it?.followUp && isAnswered(it.followUp.answer) && !it.followUp.evaluation
        return pendingMain || pendingFollow ? [i] : []
      })
      setConfirm({ kind: 'unsent', indexes })
      return
    }
    const unanswered = total - answeredCount
    if (unanswered > 0 && !force) {
      setConfirm({ kind: 'unanswered', count: unanswered })
      return
    }
    dispatch({ type: 'FINISH' })
    router.push(`/results/${session.id}`)
  }

  return (
    <div className="mx-auto flex w-full max-w-prose flex-col gap-8 px-5 py-8 sm:px-8 lg:py-12">
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-sm text-ink-2">
            <span className="font-semibold text-ink">{roleLabel(config.role)}</span> ·{' '}
            {levelLabel(config.level)} · {t.modes[config.mode].label}
          </p>
          {config.timerMinutes && session.startedAt && (
            <Timer startedAt={session.startedAt} minutes={config.timerMinutes} />
          )}
        </div>
        <ProgressTicks
          states={ticks}
          current={currentIndex}
          label={t.test.progressLabel(answeredCount, skippedCount, total, currentIndex + 1)}
        />
        <nav aria-label={t.test.navLabel}>
          <ol className="flex flex-wrap gap-1.5">
            {questions.map((q, i) => (
              <li key={q.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  disabled={evaluating}
                  aria-current={i === currentIndex ? 'step' : undefined}
                  aria-label={`${t.test.questionOf(i + 1, total)}${ticks[i] === 'answered' ? ', respondida' : ticks[i] === 'skipped' ? ', pulada' : ''}`}
                  className={cn(
                    'size-8 rounded-sm border text-xs tabular-nums transition-colors disabled:cursor-not-allowed',
                    i === currentIndex
                      ? 'border-ink bg-ink text-paper'
                      : ticks[i] === 'answered'
                        ? 'border-rule-strong bg-surface text-ink hover:border-ink'
                        : ticks[i] === 'skipped'
                          ? 'border-dashed border-rule-strong text-ink-2 hover:border-ink'
                          : 'border-rule text-ink-3 hover:border-rule-strong hover:text-ink',
                  )}
                >
                  {i + 1}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </header>

      <article className="flex flex-col gap-6" aria-labelledby={headingId}>
        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold tracking-[0.08em] text-ink-3 uppercase">
            {t.test.questionOf(currentIndex + 1, total)} · {question.competency} ·{' '}
            {t.questionTypes[question.type]}
          </p>
          <h1
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-2xl leading-snug font-medium whitespace-pre-line focus:outline-none sm:text-[1.625rem]"
          >
            {question.prompt}
          </h1>
          {question.type === 'code' && (
            <CodeBlock code={question.code} language={question.codeLanguage} />
          )}
        </div>

        {objective ? (
          <QuizAnswer
            key={question.id}
            question={question}
            item={item}
            labelledBy={headingId}
            revealed={config.quizFeedback === 'immediate' && Boolean(item.submittedAt)}
            canCheck={config.quizFeedback === 'immediate' && answered && !item.submittedAt}
            onAnswer={(answer) => dispatch({ type: 'ANSWER', questionId: question.id, answer })}
            onCheck={() => dispatch({ type: 'CHECK_ANSWER', questionId: question.id })}
          />
        ) : (
          <InterviewAnswer
            key={question.id}
            question={question}
            item={item}
            language={config.language}
            busy={evaluating}
            pending={session.pending?.questionId === question.id ? session.pending.target : null}
            onAnswer={(text) =>
              dispatch({ type: 'ANSWER', questionId: question.id, answer: { kind: 'text', text } })
            }
            onAnswerFollowUp={(text) =>
              dispatch({
                type: 'ANSWER_FOLLOW_UP',
                questionId: question.id,
                answer: { kind: 'text', text },
              })
            }
            onSubmit={(target) =>
              dispatch({ type: 'SUBMIT_FOR_EVALUATION', questionId: question.id, target })
            }
          />
        )}
      </article>

      {confirm?.kind === 'unanswered' && (
        <Notice
          tone="warning"
          role="alert"
          title={t.test.finishConfirm(confirm.count)}
          action={
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => finish(true)}>{t.test.finishAnyway}</Button>
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                {t.test.keepGoing}
              </Button>
            </div>
          }
        />
      )}
      {confirm?.kind === 'unsent' && (
        <Notice
          tone="warning"
          role="alert"
          title={t.test.unsentTitle}
          action={
            <div className="flex flex-wrap gap-2">
              {confirm.indexes.map((i) => (
                <Button key={i} variant="secondary" onClick={() => goTo(i)}>
                  {t.test.questionOf(i + 1, total)}
                </Button>
              ))}
            </div>
          }
        >
          {t.test.unsentBody}
        </Notice>
      )}

      <footer className="flex flex-col gap-4 border-t border-rule pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="quiet"
            onClick={() => goTo(currentIndex - 1)}
            disabled={currentIndex === 0 || evaluating}
          >
            ← {t.test.previous}
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            {!answered && !locked && !isLast && (
              <Button
                variant="quiet"
                disabled={evaluating}
                onClick={() => {
                  setConfirm(null)
                  dispatch({ type: 'SKIP', questionId: question.id })
                }}
              >
                {t.test.skip}
              </Button>
            )}
            {isLast ? (
              <Button onClick={() => finish()} disabled={evaluating}>
                {t.test.finish}
              </Button>
            ) : (
              <Button
                variant={answered ? 'primary' : 'secondary'}
                onClick={() => goTo(currentIndex + 1)}
                disabled={evaluating}
              >
                {t.test.next} →
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-3">
          <span className="hidden sm:inline">{t.test.keyboardHint}</span>
          {!isLast && (
            <button
              type="button"
              onClick={() => finish()}
              disabled={evaluating}
              className="underline-offset-4 hover:text-ink hover:underline disabled:opacity-50"
            >
              {t.test.finish}
            </button>
          )}
        </div>
        {evaluating && <p className="text-xs text-ink-3">{t.test.evaluatingBlocked}</p>}
      </footer>
    </div>
  )
}
