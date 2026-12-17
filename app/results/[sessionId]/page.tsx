import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ResultsView } from '@/components/results/results-view'
import { t } from '@/lib/i18n'

export const metadata: Metadata = { title: t.results.title, robots: { index: false } }

/** Como o teste, o resultado é montado só no navegador a partir do localStorage. */
export default function ResultsPage() {
  return (
    <Suspense fallback={null}>
      <ResultsView />
    </Suspense>
  )
}
