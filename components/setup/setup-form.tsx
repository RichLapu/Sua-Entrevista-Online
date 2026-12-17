'use client'

import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { ChoiceList, Segmented } from '@/components/ui/choice'
import { Field, Input } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { t } from '@/lib/i18n'
import {
  DIFFICULTIES,
  FOCUSES,
  LANGUAGES,
  LEVELS,
  LIMITS,
  type Level,
  MODES,
  type Mode,
  QUESTION_TYPES_BY_MODE,
  QUIZ_FEEDBACK,
  type QuestionType,
  TestConfig,
  defaultConfig,
} from '@/lib/schemas'
import { startSession } from '@/lib/session/start'
import { readLastConfig } from '@/lib/storage/prefs'

const COUNTS = [3, 5, 8, 10, 15]
const TIMERS = [null, 10, 20, 30, 45] as const

type Draft = Omit<TestConfig, 'level'> & { level: Level | null }

function initialDraft(): Draft {
  const last = readLastConfig()
  return last ?? { ...defaultConfig('quiz'), role: '', level: null }
}

/** Renderizado só no navegador (lê a última configuração do localStorage). */
export function SetupForm() {
  const router = useRouter()
  const [draft, setDraft] = useState<Draft>(initialDraft)
  const [errors, setErrors] = useState<{
    role?: string
    level?: string
    types?: string
    form?: string
  }>({})
  const [submitting, setSubmitting] = useState(false)

  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  const changeMode = (mode: Mode) => {
    const defaults = defaultConfig(mode)
    update({ mode, questionTypes: defaults.questionTypes, questionCount: defaults.questionCount })
  }

  const toggleType = (type: QuestionType) => {
    const has = draft.questionTypes.includes(type)
    update({
      questionTypes: has
        ? draft.questionTypes.filter((x) => x !== type)
        : [...draft.questionTypes, type],
    })
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = TestConfig.safeParse(draft)
    if (!parsed.success) {
      const paths = new Set(parsed.error.issues.map((i) => i.path[0]))
      setErrors({
        role: paths.has('role') ? t.setup.errors.role : undefined,
        level: paths.has('level') ? t.setup.errors.level : undefined,
        types: paths.has('questionTypes') ? t.setup.errors.types : undefined,
        form: t.setup.errors.generic,
      })
      return
    }
    setSubmitting(true)
    const id = startSession(parsed.data)
    if (!id) {
      setSubmitting(false)
      setErrors({ form: t.setup.errors.storage })
      return
    }
    router.push(`/test/${id}`)
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-12">
      <Step n={1}>
        <Field label={t.setup.roleLabel} hint={t.setup.roleHint} error={errors.role}>
          {(props) => (
            <Input
              {...props}
              name="role"
              value={draft.role}
              maxLength={LIMITS.roleMax}
              autoComplete="off"
              placeholder={t.setup.rolePlaceholder}
              onChange={(e) => update({ role: e.target.value })}
            />
          )}
        </Field>
        <div className="mt-3" role="group" aria-label={t.setup.suggestions}>
          <div className="flex flex-wrap gap-2">
            {t.roleSuggestions.map((role) => (
              <Chip key={role} selected={draft.role === role} onClick={() => update({ role })}>
                {role}
              </Chip>
            ))}
          </div>
        </div>
      </Step>

      <Step n={2}>
        <ChoiceList
          name="level"
          legend={t.setup.levelLabel}
          value={draft.level}
          onChange={(level) => update({ level })}
          options={LEVELS.map((l) => ({
            value: l,
            label: t.levels[l].label,
            hint: t.levels[l].hint,
          }))}
        />
        {errors.level && !draft.level && <p className="mt-2 text-sm text-danger">{errors.level}</p>}
      </Step>

      <Step n={3}>
        <ChoiceList
          name="mode"
          columns={2}
          legend={t.setup.modeLabel}
          value={draft.mode}
          onChange={changeMode}
          options={MODES.map((m) => ({ value: m, label: t.modes[m].label, hint: t.modes[m].hint }))}
        />

        <details className="group mt-6 rounded-lg border border-rule">
          <summary className="flex cursor-pointer list-none items-baseline justify-between gap-4 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="block text-sm font-semibold">{t.setup.advanced}</span>
              <span className="block text-sm text-ink-2">{t.setup.advancedHint}</span>
            </span>
            <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <div className="grid gap-7 border-t border-rule px-4 py-6">
            <Segmented
              name="count"
              legend={t.setup.count}
              value={String(draft.questionCount)}
              onChange={(v) => update({ questionCount: Number(v) })}
              options={COUNTS.map((n) => ({ value: String(n), label: n }))}
            />

            <fieldset>
              <legend className="mb-1 text-sm font-semibold">{t.setup.types}</legend>
              <p className="mb-2 text-sm text-ink-2">{t.setup.typesHint}</p>
              <div className="flex flex-wrap gap-2">
                {QUESTION_TYPES_BY_MODE[draft.mode].map((type) => (
                  <Chip
                    key={type}
                    selected={draft.questionTypes.includes(type)}
                    onClick={() => toggleType(type)}
                  >
                    {t.questionTypes[type]}
                  </Chip>
                ))}
              </div>
              {errors.types && <p className="mt-2 text-sm text-danger">{errors.types}</p>}
            </fieldset>

            <div className="grid gap-7 sm:grid-cols-2">
              <Segmented
                name="difficulty"
                legend={t.setup.difficulty}
                value={draft.difficulty}
                onChange={(difficulty) => update({ difficulty })}
                options={DIFFICULTIES.map((d) => ({ value: d, label: t.difficulties[d] }))}
              />
              <Segmented
                name="focus"
                legend={t.setup.focus}
                value={draft.focus}
                onChange={(focus) => update({ focus })}
                options={FOCUSES.map((f) => ({ value: f, label: t.focuses[f] }))}
              />
              <Segmented
                name="language"
                legend={t.setup.language}
                value={draft.language}
                onChange={(language) => update({ language })}
                options={LANGUAGES.map((l) => ({ value: l, label: t.setup.languages[l] }))}
              />
              {draft.mode === 'quiz' && (
                <Segmented
                  name="quizFeedback"
                  legend={t.setup.quizFeedback}
                  value={draft.quizFeedback}
                  onChange={(quizFeedback) => update({ quizFeedback })}
                  options={QUIZ_FEEDBACK.map((f) => ({
                    value: f,
                    label: t.setup.quizFeedbackOptions[f],
                  }))}
                />
              )}
            </div>

            <div>
              <Segmented
                name="timer"
                legend={t.setup.timer}
                value={String(draft.timerMinutes ?? 'none')}
                onChange={(v) => update({ timerMinutes: v === 'none' ? null : Number(v) })}
                options={TIMERS.map((m) => ({
                  value: String(m ?? 'none'),
                  label: m === null ? t.setup.timerNone : t.setup.timerMinutes(m),
                }))}
              />
              <p className="mt-2 text-sm text-ink-2">{t.setup.timerHint}</p>
            </div>
          </div>
        </details>
      </Step>

      <div className="flex flex-col gap-4 border-t border-rule pt-8 sm:pl-14">
        {errors.form && <Notice tone="danger" role="alert" title={errors.form} />}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button type="submit" size="lg" disabled={submitting}>
            {t.setup.submit}
          </Button>
          <p className="max-w-sm text-xs text-ink-3">{t.setup.privacy}</p>
        </div>
      </div>
    </form>
  )
}

/** Passo numerado: o número fica na margem, como num caderno. */
function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 sm:grid-cols-[2.5rem_1fr] sm:gap-4">
      <span aria-hidden className="font-display text-2xl leading-none text-accent sm:pt-0.5">
        {n}
      </span>
      <div>{children}</div>
    </section>
  )
}
