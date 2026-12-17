import Link from 'next/link'
import { t } from '@/lib/i18n'
import { ThemeToggle } from './theme-toggle'

export function SiteHeader() {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="group flex items-baseline gap-2.5" aria-label={t.app.name}>
          {/* Marca: um traço de marca-texto, como anotação na margem de um caderno. */}
          <span
            aria-hidden
            className="h-3.5 w-1.5 translate-y-0.5 rounded-[1px] bg-accent transition-transform group-hover:-rotate-6"
          />
          <span className="font-display text-lg font-semibold tracking-tight">
            Sua Entrevista <span className="font-normal italic text-ink-2">Online</span>
          </span>
        </Link>
        <nav aria-label={t.nav.primary} className="flex items-center gap-1">
          <Link
            href="/history"
            className="rounded-md px-2.5 py-1.5 text-sm text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
          >
            {t.nav.history}
          </Link>
          <Link
            href="/settings"
            className="rounded-md px-2.5 py-1.5 text-sm text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
          >
            {t.nav.settings}
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
