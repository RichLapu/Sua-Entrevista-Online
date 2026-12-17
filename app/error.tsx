'use client'

import { Button, ButtonLink } from '@/components/ui/button'
import { t } from '@/lib/i18n'

/**
 * Falha inesperada de renderização. Não mostramos a mensagem técnica (pode conter dados
 * da sessão) nem a registramos: os dados do usuário continuam no navegador.
 */
export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return (
    <div className="mx-auto w-full max-w-prose px-5 py-24 sm:px-8" role="alert">
      <p className="text-sm font-semibold text-danger">{t.crash.eyebrow}</p>
      <h1 className="mt-3 text-2xl font-semibold">{t.crash.title}</h1>
      <p className="mt-4 text-ink-2">{t.crash.body}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>{t.crash.retry}</Button>
        <ButtonLink href="/" variant="secondary">
          {t.crash.back}
        </ButtonLink>
      </div>
    </div>
  )
}
