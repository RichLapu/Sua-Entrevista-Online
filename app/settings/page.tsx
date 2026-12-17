import type { Metadata } from 'next'
import { ByokForm } from '@/components/settings/byok-form'
import { t } from '@/lib/i18n'

export const metadata: Metadata = { title: t.settings.title }

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-prose px-5 py-12 sm:px-8 lg:py-16">
      <h1 className="text-3xl font-semibold">{t.settings.title}</h1>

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
          <ByokForm />
        </div>
      </section>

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
