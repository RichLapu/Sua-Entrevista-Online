import type { Metadata } from 'next'
import { HistoryList } from '@/components/history/history-list'
import { t } from '@/lib/i18n'

export const metadata: Metadata = { title: t.history.title }

export default function HistoryPage() {
  return (
    <div className="mx-auto w-full max-w-[52rem] px-5 py-12 sm:px-8 lg:py-16">
      <header className="mb-10">
        <h1 className="text-3xl font-semibold">{t.history.title}</h1>
        <p className="mt-3 text-ink-2">{t.history.lede}</p>
      </header>
      <HistoryList />
    </div>
  )
}
