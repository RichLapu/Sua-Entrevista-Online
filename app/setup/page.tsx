import type { Metadata } from 'next'
import { ClientOnlySetup } from '@/components/setup/client-only-setup'
import { t } from '@/lib/i18n'

export const metadata: Metadata = { title: t.setup.title }

export default function SetupPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-12 sm:px-8 lg:py-16">
      <header className="mb-12 sm:pl-14">
        <h1 className="text-3xl font-semibold">{t.setup.title}</h1>
        <p className="mt-3 text-lg text-ink-2">{t.setup.lede}</p>
      </header>
      <ClientOnlySetup />
    </div>
  )
}
