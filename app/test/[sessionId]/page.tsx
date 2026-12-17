import type { Metadata } from 'next'
import { Suspense } from 'react'
import { TestRunner } from '@/components/test/test-runner'
import { t } from '@/lib/i18n'

export const metadata: Metadata = { title: t.test.title, robots: { index: false } }

/**
 * Página estática: o id vem da URL no cliente (useParams) e a sessão do localStorage.
 * O servidor nunca vê o conteúdo do teste.
 */
export default function TestPage() {
  return (
    <Suspense fallback={null}>
      <TestRunner />
    </Suspense>
  )
}
