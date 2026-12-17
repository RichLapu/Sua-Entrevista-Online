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
            {t.footer.createdBy} <span className="font-semibold text-ink-2">{t.footer.author}</span>
          </p>
          <p>{t.footer.rights}</p>
        </div>
      </div>
    </footer>
  )
}
