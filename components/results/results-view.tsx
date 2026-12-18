'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { EvaluationView } from '@/components/test/evaluation-view'
import { StateMessage } from '@/components/test/state-message'
import { Button, ButtonLink } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { CodeBlock } from '@/components/ui/code-block'
import { ScoreBar } from '@/components/ui/score-bar'
import { ScoreRing } from '@/components/ui/score-ring'
import { useTestSession } from '@/lib/hooks/use-test-session'
import { locale, t } from '@/lib/i18n'
import { levelLabel, roleLabel } from '@/lib/i18n/profile'
import type { Answer, Question, Session } from '@/lib/schemas'
import { type QuestionResult, computeResults } from '@/lib/session/results'
import { startRetrySession, startSession } from '@/lib/session/start'
import { saveLastConfig } from '@/lib/storage/prefs'
import { cn } from '@/lib/utils/cn'

export function ResultsView() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const { snapshot, session } = useTestSession(sessionId)

  if (snapshot.kind === 'loading') return null
  if (snapshot.kind === 'missing')
    return <StateMessage title={t.test.missingTitle} body={t.test.missingBody} />
  if (!session)
    return <StateMessage title={t.test.storageErrorTitle} body={t.test.storageErrorBody} />

  if (session.status !== 'completed') {
    return (
      <div className="mx-auto max-w-prose px-5 py-16 sm:px-8">
        <h1 className="text-2xl font-semibold">{t.results.notCompleted}</h1>
        <ButtonLink href={`/test/${session.id}`} className="mt-6">
          {t.results.continueTest}
        </ButtonLink>
      </div>
    )
  }
  return <Results session={session} />
}

/**
 * Relatório de uma sessão concluída. Com `sample`, é a página de exemplo: as ações que
 * criariam testes a partir desta sessão dão lugar a um convite para montar o seu.
 */
export function Results({ session, sample = false }: { session: Session; sample?: boolean }) {
  const router = useRouter()
  const [error, setError] = useState(false)
  const results = computeResults(session)
  const { config } = session
  const quiz = config.mode === 'quiz'
  const correct = results.questions.filter((r) => r.correct).length

  // Na impressão, abre todas as revisões (detalhes fechados não saem no papel).
  useEffect(() => {
    let opened: HTMLDetailsElement[] = []
    const before = () => {
      opened = [...document.querySelectorAll<HTMLDetailsElement>('details:not([open])')]
      opened.forEach((d) => (d.open = true))
    }
    const after = () => opened.forEach((d) => (d.open = false))
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [])

  const go = (id: string | null) => (id ? router.push(`/test/${id}`) : setError(true))

  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-14 px-5 py-12 sm:px-8 lg:py-16">
      <header className="relative isolate grid gap-8 overflow-hidden rounded-lg border border-rule bg-surface p-6 sm:p-8 lg:grid-cols-[1fr_20rem] lg:items-center print:border-0 print:p-0">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(520px_320px_at_12%_20%,var(--glow),transparent_70%)] print:hidden"
        />
        <div>
          <p className="text-sm text-ink-2">
            <span className="font-semibold text-ink">{roleLabel(config.role)}</span> ·{' '}
            {levelLabel(config.level)} · {t.modes[config.mode].label}
          </p>
          {/* No exemplo, a página já tem o seu próprio h1. */}
          {!sample && <h1 className="sr-only">{t.results.title}</h1>}
          <div className="mt-5 flex flex-wrap items-center gap-6">
            <ScoreRing score={results.score} size="lg" />
            <div className="min-w-0 flex-1 basis-64">
              <p className="text-sm text-ink-3">{t.results.outOf}</p>
              <p className="mt-1 max-w-prose font-display text-xl leading-snug font-semibold sm:text-2xl">
                {t.results.verdict(results.score)}
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm text-ink-2">
            {quiz
              ? t.results.correctCount(correct, results.total)
              : t.results.answered(results.answered, results.total)}
          </p>
          {session.completedAt && (
            <p className="mt-1 hidden text-sm text-ink-2 print:block">
              {t.results.completedOn(
                new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(
                  new Date(session.completedAt),
                ),
              )}
            </p>
          )}
        </div>

        <section
          aria-labelledby="actions"
          className="flex flex-col gap-3 lg:items-stretch print:hidden"
        >
          <h2 id="actions" className="sr-only">
            {t.results.actions}
          </h2>
          {sample ? (
            <>
              <ButtonLink href="/setup" size="lg">
                {t.sample.cta}
                <span aria-hidden>→</span>
              </ButtonLink>
              <p className="text-sm text-ink-2">{t.sample.ctaHint}</p>
            </>
          ) : (
            <>
              {results.weakQuestionIds.length > 0 && (
                <Button
                  size="lg"
                  onClick={() => go(startRetrySession(session, results.weakQuestionIds))}
                >
                  {t.results.retryWeak(results.weakQuestionIds.length)}
                </Button>
              )}
              <Button
                variant={results.weakQuestionIds.length > 0 ? 'secondary' : 'primary'}
                onClick={() => go(startSession(config))}
              >
                {t.results.newSame}
              </Button>
              <Button
                variant="quiet"
                onClick={() => {
                  saveLastConfig(config)
                  router.push('/setup')
                }}
              >
                {t.results.changeConfig}
              </Button>
              <Button variant="quiet" onClick={() => window.print()}>
                {t.results.print}
              </Button>
              {error && <Notice tone="danger" role="alert" title={t.results.retryFailed} />}
            </>
          )}
        </section>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="competencies"
          className="rounded-lg border border-rule bg-surface p-6 print:border-0 print:p-0"
        >
          <h2 id="competencies" className="text-xl font-semibold">
            {t.results.competencies}
          </h2>
          <ul className="mt-5 flex flex-col gap-4">
            {results.competencies.map((c) => (
              <li key={c.name} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span>{c.name}</span>
                  <span className="text-ink-2 tabular-nums">{t.common.score(c.score)}</span>
                </div>
                <ScoreBar value={c.score} max={10} />
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="study"
          className="rounded-lg border border-rule bg-surface p-6 print:border-0 print:p-0"
        >
          <h2 id="study" className="text-xl font-semibold">
            {t.results.study}
          </h2>
          {results.studyTopics.length > 0 ? (
            <ul className="mt-5 flex flex-wrap gap-2">
              {results.studyTopics.map((topic) => (
                <li
                  key={topic}
                  className="rounded-sm border border-rule bg-surface px-3 py-1.5 text-sm"
                >
                  {topic}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-ink-2">{t.results.allGood}</p>
          )}

          {!quiz && (
            <>
              <h2 className="mt-10 text-xl font-semibold">{t.results.best}</h2>
              {results.best.length > 0 ? (
                <ul className="mt-5 flex flex-col gap-4">
                  {results.best.map((r) => (
                    <li key={r.question.id} className="border-l-[3px] border-success pl-4">
                      <p className="text-sm font-semibold">
                        {r.question.competency} · {t.results.pointsFor(r.score ?? 0)}
                      </p>
                      <p className="mt-1 text-sm text-ink-2">{r.evaluation?.summary}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 text-ink-2">{t.results.noBest}</p>
              )}
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="review" className="max-w-[52rem]">
        <h2 id="review" className="text-xl font-semibold">
          {t.results.review}
        </h2>
        <ol className="mt-5 flex flex-col border-t border-rule">
          {results.questions.map((r, i) => (
            // No exemplo, a primeira questão já vem aberta para mostrar o feedback completo.
            <ReviewItem key={r.question.id} result={r} index={i} open={sample && i === 0} />
          ))}
        </ol>
      </section>
    </div>
  )
}

function ReviewItem({
  result,
  index,
  open = false,
}: {
  result: QuestionResult
  index: number
  open?: boolean
}) {
  const { question, item } = result
  const status = !result.answered
    ? item.skipped
      ? t.results.skipped
      : t.results.notAnswered
    : result.correct !== null
      ? result.correct
        ? t.test.correct
        : t.test.incorrect
      : result.score !== null
        ? t.results.pointsFor(result.score)
        : t.results.notAnswered

  return (
    <li className="border-b border-rule">
      <details className="group" open={open}>
        <summary className="flex cursor-pointer list-none items-baseline gap-4 py-4 [&::-webkit-details-marker]:hidden">
          <span className="w-6 shrink-0 text-sm text-ink-3 tabular-nums">{index + 1}</span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 whitespace-pre-line group-open:line-clamp-none">
              {question.prompt}
            </span>
            <span className="mt-0.5 block text-xs text-ink-3">{question.competency}</span>
          </span>
          <span
            className={cn(
              'shrink-0 text-sm font-semibold',
              result.weak ? (result.answered ? 'text-danger' : 'text-ink-3') : 'text-success',
            )}
          >
            {status}
          </span>
          <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-90">
            ›
          </span>
        </summary>
        <div className="flex flex-col gap-5 pb-6 pl-10">
          {question.type === 'code' && (
            <CodeBlock code={question.code} language={question.codeLanguage} />
          )}
          <div>
            <p className="text-xs font-semibold tracking-[0.08em] text-ink-3 uppercase">
              {t.results.yourAnswer}
            </p>
            <p
              className={cn(
                'mt-1 text-ink-2',
                question.type === 'code'
                  ? 'overflow-x-auto rounded-md border border-rule bg-sunken p-3 font-mono text-sm leading-6 whitespace-pre-wrap [tab-size:4]'
                  : 'whitespace-pre-line',
              )}
            >
              {answerText(question, item.answer)}
            </p>
          </div>
          {(question.type === 'multiple_choice' || question.type === 'true_false') && (
            <div className="border-l-[3px] border-success pl-4">
              <p className="text-sm font-semibold">
                {t.results.correctAnswer}: {correctText(question)}
              </p>
              <p className="mt-1 text-sm whitespace-pre-line text-ink-2">{question.explanation}</p>
            </div>
          )}
          {item.evaluation && <EvaluationView evaluation={item.evaluation} compact />}
          {item.followUp?.evaluation && (
            <div className="border-l-[3px] border-accent pl-4">
              <p className="text-xs font-semibold tracking-[0.08em] text-accent uppercase">
                {t.results.followUp}
              </p>
              <p className="mt-1 whitespace-pre-line">{item.followUp.prompt}</p>
              <p className="mt-2 whitespace-pre-line text-ink-2">
                {answerText(question, item.followUp.answer)}
              </p>
              <div className="mt-4">
                <EvaluationView evaluation={item.followUp.evaluation} compact />
              </div>
            </div>
          )}
        </div>
      </details>
    </li>
  )
}

function answerText(q: Question, a: Answer | undefined): string {
  if (!a) return t.results.notAnswered
  if (a.kind === 'text') return a.text.trim() || t.results.notAnswered
  if (a.kind === 'boolean') return a.value ? t.test.trueLabel : t.test.falseLabel
  if (q.type === 'multiple_choice') return q.options.find((o) => o.id === a.optionId)?.text ?? '—'
  return '—'
}

function correctText(q: Question): string {
  if (q.type === 'multiple_choice')
    return q.options.find((o) => o.id === q.correctOptionId)?.text ?? '—'
  if (q.type === 'true_false') return q.correctAnswer ? t.test.trueLabel : t.test.falseLabel
  return ''
}
