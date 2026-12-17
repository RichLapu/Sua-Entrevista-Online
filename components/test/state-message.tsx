import { ButtonLink } from '@/components/ui/button'
import { t } from '@/lib/i18n'

/** Estados sem conteúdo (teste não encontrado, storage ilegível): explicam e oferecem saída. */
export function StateMessage({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto max-w-prose px-5 py-16 sm:px-8 lg:py-24">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-3 text-ink-2">{body}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/setup">{t.common.newTest}</ButtonLink>
        <ButtonLink href="/history" variant="secondary">
          {t.nav.history}
        </ButtonLink>
      </div>
    </div>
  )
}
