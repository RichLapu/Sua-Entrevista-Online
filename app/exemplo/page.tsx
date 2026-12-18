import type { Metadata } from 'next'
import { Results } from '@/components/results/results-view'
import { t } from '@/lib/i18n'
import { SAMPLE_SESSION } from '@/lib/sample/session'

export const metadata: Metadata = { title: t.sample.title, description: t.sample.lede }

/**
 * Resultado de uma entrevista de exemplo, pronto. Não lê o navegador nem chama a IA:
 * os dados são fixos, então a página é estática.
 */
export default function SamplePage() {
  return (
    <>
      <div className="mx-auto w-full max-w-page px-5 pt-12 sm:px-8 lg:pt-16">
        <p className="inline-flex items-center gap-2 rounded-full border border-rule bg-accent-soft/40 px-3.5 py-1.5 text-xs font-medium text-ink-2">
          <span aria-hidden className="size-1.5 rounded-full bg-accent shadow-glow" />
          {t.sample.badge}
        </p>
        <h1 className="mt-5 text-3xl font-semibold sm:text-4xl">{t.sample.heading}</h1>
        <p className="mt-3 max-w-prose text-ink-2">{t.sample.lede}</p>
        <p className="mt-2 max-w-prose text-sm text-ink-3">{t.sample.note}</p>
      </div>
      <Results session={SAMPLE_SESSION} sample />
    </>
  )
}
