'use client'

import { useHydrated } from '@/lib/hooks/use-hydrated'
import { SetupForm } from './setup-form'

/** O formulário começa com a última configuração salva, então só existe no navegador. */
export function ClientOnlySetup() {
  const hydrated = useHydrated()
  if (!hydrated) {
    return (
      <div aria-hidden className="flex flex-col gap-12">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-lg bg-sunken sm:ml-14" />
        ))}
      </div>
    )
  }
  return <SetupForm />
}
