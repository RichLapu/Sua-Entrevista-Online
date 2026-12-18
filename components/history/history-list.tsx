'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import { Button, ButtonLink } from '@/components/ui/button'
import { ScoreRing } from '@/components/ui/score-ring'
import { locale, t } from '@/lib/i18n'
import { levelLabel, roleLabel } from '@/lib/i18n/profile'
import { getSessionRepository } from '@/lib/session/repository'
import type { SessionSummary } from '@/lib/storage/session-store'

const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })

export function HistoryList() {
  const repo = getSessionRepository()
  const sessions = useSyncExternalStore(repo.subscribe, repo.list, () => null)

  if (sessions === null) {
    return <div aria-hidden className="h-40 animate-pulse rounded-lg bg-sunken" />
  }
  if (sessions.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-rule-strong px-6 py-12 text-center">
        <p className="font-semibold">{t.history.empty}</p>
        <p className="mt-2 text-sm text-ink-2">{t.history.emptyHint}</p>
        <ButtonLink href="/setup" className="mt-6">
          {t.common.newTest}
        </ButtonLink>
      </div>
    )
  }
  return (
    <ul className="flex flex-col gap-3">
      {sessions.map((s) => (
        <HistoryRow key={s.id} summary={s} onRemove={() => repo.remove(s.id)} />
      ))}
    </ul>
  )
}

function HistoryRow({ summary: s, onRemove }: { summary: SessionSummary; onRemove: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const completed = s.status === 'completed'
  const href = completed ? `/results/${s.id}` : `/test/${s.id}`
  const status = completed ? null : s.status === 'error' ? t.history.failed : t.history.inProgress

  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-lg border border-rule bg-surface p-4 transition-[border-color,transform] hover:-translate-y-0.5 hover:border-rule-strong sm:px-5">
      <div className="grid w-12 shrink-0 place-items-center">
        {s.score !== null ? (
          <ScoreRing score={s.score} size="sm" />
        ) : (
          <span className="font-display text-2xl text-ink-3" aria-hidden>
            —
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <Link href={href} className="font-semibold underline-offset-4 hover:underline">
          {roleLabel(s.role)}
        </Link>
        <p className="mt-0.5 text-sm text-ink-2">
          {levelLabel(s.level)} · {t.modes[s.mode].label} · {t.history.questions(s.questionCount)} ·{' '}
          <time dateTime={s.updatedAt}>{dateFormat.format(new Date(s.updatedAt))}</time>
          {status && (
            <>
              {' '}
              · <span className="font-semibold text-ink">{status}</span>
            </>
          )}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {confirming ? (
          <>
            <span className="text-sm text-ink-2" role="alert">
              {t.history.removeConfirm}
            </span>
            <Button variant="secondary" onClick={onRemove}>
              {t.history.removeYes}
            </Button>
            <Button variant="quiet" onClick={() => setConfirming(false)}>
              {t.common.cancel}
            </Button>
          </>
        ) : (
          <>
            <ButtonLink href={href} variant="secondary">
              {completed ? t.history.view : t.history.continue}
            </ButtonLink>
            <Button
              variant="quiet"
              onClick={() => setConfirming(true)}
              aria-label={`${t.history.remove}: ${roleLabel(s.role)}`}
            >
              {t.history.remove}
            </Button>
          </>
        )}
      </div>
    </li>
  )
}
