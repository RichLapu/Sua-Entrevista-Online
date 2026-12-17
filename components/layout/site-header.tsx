import Link from 'next/link'
import { t } from '@/lib/i18n'
import { ThemeToggle } from './theme-toggle'

export function SiteHeader() {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex min-h-16 max-w-page flex-wrap items-center justify-between gap-y-1 py-2.5 sm:py-0 gap-3 px-4 sm:gap-4 sm:px-8">
        <Link href="/" className="group flex items-baseline gap-2.5" aria-label={t.app.name}>
          {/* Marca: um traço de marca-texto, como anotação na margem de um caderno. */}
          <span
            aria-hidden
            className="h-3.5 w-1.5 translate-y-0.5 rounded-[1px] bg-accent transition-transform group-hover:-rotate-6"
          />
          <span className="font-display text-base font-semibold tracking-tight whitespace-nowrap sm:text-lg">
            Sua Entrevista <span className="font-normal italic text-ink-2">Online</span>
          </span>
        </Link>
        <nav
          aria-label={t.nav.primary}
          className="-ml-2 flex items-center sm:ml-0 gap-0.5 print:hidden sm:gap-1"
        >
          <Link
            href="/history"
            className="rounded-md px-2 py-1.5 text-sm whitespace-nowrap sm:px-2.5 text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
          >
            {t.nav.history}
          </Link>
          <Link
            href="/settings"
            className="rounded-md px-2 py-1.5 text-sm whitespace-nowrap sm:px-2.5 text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
          >
            <span className="sm:hidden">{t.nav.settingsShort}</span>
            <span className="hidden sm:inline">{t.nav.settings}</span>
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
