'use client'

import { useState } from 'react'
import { useHydrated } from '@/lib/hooks/use-hydrated'
import { t } from '@/lib/i18n'
import { ByokForm } from './byok-form'
import { DataSection } from './data-section'

/** Lado do navegador das configurações. Apagar tudo remonta o formulário da chave. */
export function SettingsPanels() {
  const [version, setVersion] = useState(0)
  const hydrated = useHydrated()
  return (
    <>
      <section aria-labelledby="byok" className="mt-12">
        <h2 id="byok" className="text-xl font-semibold">
          {t.settings.byokTitle}
        </h2>
        <p className="mt-2 text-ink-2">{t.settings.byokLede}</p>
        <p className="mt-2 text-sm">
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-4 hover:text-accent-hover"
          >
            {t.settings.byokHowTo}
          </a>
        </p>
        <div className="mt-6">
          <ByokForm key={version} />
        </div>
      </section>
      <section aria-labelledby="data" className="mt-16 border-t border-rule pt-10">
        <h2 id="data" className="text-xl font-semibold">
          {t.settings.dataTitle}
        </h2>
        <p className="mt-2 text-ink-2">{t.settings.dataLede}</p>
        <div className="mt-6">
          {hydrated ? (
            <DataSection onCleared={() => setVersion((v) => v + 1)} />
          ) : (
            <div aria-hidden className="h-32 animate-pulse rounded-lg bg-sunken" />
          )}
        </div>
      </section>
    </>
  )
}
