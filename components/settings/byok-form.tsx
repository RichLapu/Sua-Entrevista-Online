'use client'

import { type FormEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { ApiKey } from '@/lib/ai/contracts'
import { useHydrated } from '@/lib/hooks/use-hydrated'
import { t } from '@/lib/i18n'
import { clearApiKey, isApiKeyRemembered, readApiKey, saveApiKey } from '@/lib/storage/byok'

type Status = { active: boolean; remembered: boolean }

const readStatus = (): Status => ({
  active: readApiKey() !== null,
  remembered: isApiKeyRemembered(),
})

export function ByokForm() {
  const hydrated = useHydrated()
  if (!hydrated) return <div aria-hidden className="h-48 animate-pulse rounded-lg bg-sunken" />
  return <ByokFormInner />
}

function ByokFormInner() {
  const [status, setStatus] = useState<Status>(readStatus)
  const [value, setValue] = useState('')
  const [remember, setRemember] = useState(status.remembered)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setMessage(null)
    const parsed = ApiKey.safeParse(value.trim())
    if (!parsed.success) {
      setError(t.settings.byokInvalid)
      return
    }
    if (!saveApiKey(parsed.data, remember)) {
      setError(t.setup.errors.storage)
      return
    }
    setError(null)
    setValue('')
    setStatus(readStatus())
    setMessage(t.settings.byokSaved)
  }

  function onClear() {
    clearApiKey()
    setStatus(readStatus())
    setMessage(t.settings.byokCleared)
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {status.active && (
        <p className="text-sm">
          <span aria-hidden className="mr-2 inline-block size-2 rounded-full bg-success" />
          {t.settings.byokActive(status.remembered)}
        </p>
      )}
      <Field label={t.settings.byokLabel} error={error ?? undefined}>
        {(props) => (
          <Input
            {...props}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="AIza…"
          />
        )}
      </Field>
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="mt-0.5 accent-accent"
        />
        <span>
          {t.settings.byokRemember}
          <span className="block text-ink-2">{t.settings.byokRememberHint}</span>
        </span>
      </label>
      <div className="flex flex-wrap gap-3">
        <Button type="submit">{t.settings.byokSave}</Button>
        {status.active && (
          <Button variant="secondary" onClick={onClear}>
            {t.settings.byokClear}
          </Button>
        )}
      </div>
      {message && <Notice tone="success" role="status" title={message} />}
      <p className="text-sm text-ink-2">{t.settings.byokPrivacy}</p>
    </form>
  )
}
