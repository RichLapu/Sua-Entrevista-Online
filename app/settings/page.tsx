import type { Metadata } from 'next'
import { SettingsPanels } from '@/components/settings/settings-panels'
import { t } from '@/lib/i18n'

export const metadata: Metadata = { title: t.settings.title }

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-prose px-5 py-12 sm:px-8 lg:py-16">
      <h1 className="text-3xl font-semibold">{t.settings.title}</h1>
      <SettingsPanels />
      <section aria-labelledby="privacy" className="mt-16 border-t border-rule pt-10">
        <h2 id="privacy" className="text-xl font-semibold">
          {t.settings.privacyTitle}
        </h2>
        {t.settings.privacyBody.map((p) => (
          <p key={p} className="mt-3 text-ink-2">
            {p}
          </p>
        ))}
      </section>
    </div>
  )
}
