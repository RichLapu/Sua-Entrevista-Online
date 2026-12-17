import { t } from '@/lib/i18n'

export function SiteFooter() {
  return (
    <footer className="print:hidden mt-auto border-t border-rule">
      <div className="mx-auto flex max-w-page flex-col gap-1 px-5 py-6 text-xs text-ink-3 sm:flex-row sm:justify-between sm:px-8">
        <p>{t.footer.privacy}</p>
        <p>{t.footer.portfolio}</p>
      </div>
    </footer>
  )
}
