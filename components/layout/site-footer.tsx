import { t } from '@/lib/i18n'

export function SiteFooter() {
  return (
    <footer className="print:hidden mt-auto border-t border-rule">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-5 py-6 text-xs text-ink-3 sm:flex-row sm:justify-between sm:gap-8 sm:px-8">
        <div className="flex flex-col gap-1">
          <p>{t.footer.privacy}</p>
          <p>{t.footer.portfolio}</p>
        </div>
        <div className="flex flex-col gap-1 sm:text-right">
          <p>
            {t.footer.createdBy}{' '}
            <a
              href={t.footer.authorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink-2 underline decoration-rule underline-offset-4 transition-colors hover:text-ink hover:decoration-current"
            >
              {t.footer.author}
              <span className="sr-only"> {t.footer.opensInNewTab}</span>
            </a>
          </p>
          <p>{t.footer.rights}</p>
        </div>
      </div>
    </footer>
  )
}
