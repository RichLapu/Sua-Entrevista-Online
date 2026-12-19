'use client'

import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { ChoiceList, Segmented } from '@/components/ui/choice'
import { Field, Input, Textarea } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { usePdfImport } from '@/lib/hooks/use-pdf-import'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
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
  type TestConfig,
  TestSetup,
  defaultConfig,
} from '@/lib/schemas'
import { startSession } from '@/lib/session/start'
import { readLastConfig } from '@/lib/storage/prefs'

const COUNTS = [3, 5, 8, 10, 15]
const TIMERS = [null, 10, 20, 30, 45] as const

type Draft = Omit<TestConfig, 'role' | 'level'> & { role: string; level: Level | null }

/** De onde vem a vaga: do anúncio colado (a IA lê cargo e nível) ou só do cargo digitado. */
type Source = 'posting' | 'role'
const SOURCES: Source[] = ['posting', 'role']
/** No passo do nível, com anúncio: deixar a IA identificar. */
const AUTO_LEVEL = 'auto'

function initialDraft(): Draft {
  const last = readLastConfig()
  if (!last) return { ...defaultConfig('quiz'), role: '', level: null }
  return { ...last, role: last.role ?? '', level: last.level ?? null }
}

/**
 * O que vai para a sessão. Com o anúncio, o cargo digitado é ignorado (vem do anúncio) e o
 * nível é opcional. Com o cargo, o anúncio não vai: a outra aba não está à vista.
 */
function toSetup(draft: Draft, source: Source): unknown {
  const { role, level, jobPosting, ...rest } = draft
  return source === 'posting'
    ? { ...rest, jobPosting, level: level ?? undefined }
    : { ...rest, role, level: level ?? undefined }
}

/** Renderizado só no navegador (lê a última configuração do localStorage). */
export function SetupForm() {
  const router = useRouter()
  const [draft, setDraft] = useState<Draft>(initialDraft)
  const [source, setSource] = useState<Source>('posting')
  const [errors, setErrors] = useState<{
    role?: string
    posting?: string
    level?: string
    types?: string
    context?: string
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
    const parsed = TestSetup.safeParse(toSetup(draft, source))
    if (!parsed.success) {
      const paths = new Set(parsed.error.issues.map((i) => i.path[0]))
      // Na aba do anúncio, faltar o cargo quer dizer que o anúncio está vazio.
      const noPosting = source === 'posting' && (paths.has('role') || paths.has('jobPosting'))
      setErrors({
        role: source === 'role' && paths.has('role') ? t.setup.errors.role : undefined,
        posting: noPosting ? t.setup.errors.posting : undefined,
        // Com o anúncio, o nível é opcional: só cobramos na aba do cargo.
        level: source === 'role' && paths.has('level') ? t.setup.errors.level : undefined,
        types: paths.has('questionTypes') ? t.setup.errors.types : undefined,
        context:
          paths.has('jobPosting') || paths.has('resume') ? t.setup.errors.context : undefined,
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
        <Segmented
          name="source"
          legend={t.setup.sourceLabel}
          value={source}
          onChange={(s) => {
            setSource(s)
            setErrors({})
          }}
          options={SOURCES.map((s) => ({ value: s, label: t.setup.sources[s] }))}
        />

        <div className="mt-6">
          {source === 'posting' ? (
            <PastedField
              label={t.setup.postingLabel}
              hint={t.setup.postingHint}
              placeholder={t.setup.postingPlaceholder}
              name="jobPosting"
              value={draft.jobPosting ?? ''}
              error={errors.posting}
              tall
              onChange={(jobPosting) => update({ jobPosting })}
            />
          ) : (
            <>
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
                    <Chip
                      key={role}
                      selected={draft.role === role}
                      onClick={() => update({ role })}
                    >
                      {role}
                    </Chip>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <Resume resume={draft.resume ?? ''} error={errors.context} onChange={update} />
      </Step>

      <Step n={2}>
        <ChoiceList<Level | typeof AUTO_LEVEL>
          name="level"
          legend={t.setup.levelLabel}
          value={draft.level ?? (source === 'posting' ? AUTO_LEVEL : null)}
          onChange={(level) => update({ level: level === AUTO_LEVEL ? null : level })}
          options={[
            ...(source === 'posting'
              ? [
                  {
                    value: AUTO_LEVEL,
                    label: t.setup.levelAuto,
                    hint: t.setup.levelAutoHint,
                  } as const,
                ]
              : []),
            ...LEVELS.map((l) => ({
              value: l,
              label: t.levels[l].label,
              hint: t.levels[l].hint,
            })),
          ]}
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

/** Currículo colado: opcional, recolhido para não pesar no caminho rápido. */
function Resume({
  resume,
  error,
  onChange,
}: {
  resume: string
  error?: string
  onChange: (patch: Partial<Draft>) => void
}) {
  const filled = resume.trim().length > 0
  return (
    <details
      className="group mt-6 rounded-lg border border-rule bg-surface/60 open:border-rule-strong"
      open={filled || Boolean(error)}
    >
      <summary className="flex cursor-pointer list-none items-baseline justify-between gap-4 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="flex items-center gap-2 text-sm font-semibold">
            <span aria-hidden className="text-accent">
              ✦
            </span>
            {t.setup.resumeToggle}
            {filled && (
              <span className="rounded-sm bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent">
                {t.setup.resumeFilled}
              </span>
            )}
          </span>
          <span className="block text-sm text-ink-2">{t.setup.resumeToggleHint}</span>
        </span>
        <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="grid gap-6 border-t border-rule px-4 py-5">
        <PastedField
          label={t.setup.resumeLabel}
          hint={t.setup.resumeHint}
          placeholder={t.setup.resumePlaceholder}
          name="resume"
          value={resume}
          onChange={(v) => onChange({ resume: v })}
        />
        <ResumePdf onText={(text) => onChange({ resume: text })} />
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </details>
  )
}

/** Botão para importar o currículo de um PDF; o texto vai para o campo acima. */
function ResumePdf({ onText }: { onText: (text: string) => void }) {
  const { state, importFile } = usePdfImport({ max: LIMITS.contextMax, onText })
  const reading = state.status === 'reading'
  return (
    <div className="-mt-3 flex flex-col gap-2">
      <label
        className={cn(
          'inline-flex h-10 w-fit cursor-pointer items-center gap-2 rounded-md border border-rule-strong px-4 text-sm font-medium transition-colors hover:bg-sunken focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent',
          reading && 'pointer-events-none opacity-60',
        )}
      >
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          disabled={reading}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void importFile(file)
          }}
        />
        <span aria-hidden>📄</span>
        {reading ? t.setup.resumePdf.reading : t.setup.resumePdf.attach}
      </label>
      <p className="text-xs text-ink-3">{t.setup.resumePdf.privacy}</p>
      <p role="status" className="text-sm empty:hidden">
        {state.status === 'done' && (
          <span className="text-success">
            {t.setup.resumePdf.done}
            {state.clipped && ` ${t.setup.resumePdf.clipped}`}
          </span>
        )}
        {state.status === 'error' && (
          <span className="text-danger">{t.setup.resumePdf.errors[state.code]}</span>
        )}
      </p>
    </div>
  )
}

function PastedField({
  label,
  hint,
  placeholder,
  name,
  value,
  error,
  tall,
  onChange,
}: {
  label: string
  hint: string
  placeholder: string
  name: string
  value: string
  error?: string
  /** Campo principal (o anúncio): mais alto. */
  tall?: boolean
  onChange: (value: string) => void
}) {
  const left = LIMITS.contextMax - value.length
  return (
    <Field label={label} hint={hint} error={error}>
      {(props) => (
        <div>
          <Textarea
            {...props}
            name={name}
            value={value}
            maxLength={LIMITS.contextMax}
            placeholder={placeholder}
            className={tall ? 'min-h-64 text-sm' : 'min-h-32 text-sm'}
            onChange={(e) => onChange(e.target.value)}
          />
          {value.length > 0 && (
            <p className="mt-1 text-right text-xs text-ink-3">{t.setup.charsLeft(left)}</p>
          )}
        </div>
      )}
    </Field>
  )
}

/** Passo numerado: o número fica na margem, como num caderno. */
function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 sm:grid-cols-[2.75rem_1fr] sm:gap-4">
      <span
        aria-hidden
        className="grid size-9 place-items-center rounded-full border border-accent/50 bg-accent-soft font-display text-base font-bold text-accent shadow-[0_0_18px_-4px_var(--glow-strong)]"
      >
        {n}
      </span>
      <div>{children}</div>
    </section>
  )
}
