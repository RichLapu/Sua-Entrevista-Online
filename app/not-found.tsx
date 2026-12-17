import { ButtonLink } from '@/components/ui/button'
import { t } from '@/lib/i18n'

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-prose px-5 py-24 sm:px-8">
      <p className="text-sm font-semibold text-accent">{t.notFound.eyebrow}</p>
      <h1 className="mt-3 text-2xl font-semibold">{t.notFound.title}</h1>
      <p className="mt-4 text-ink-2">{t.notFound.body}</p>
      <ButtonLink href="/" variant="secondary" className="mt-8">
        {t.notFound.back}
      </ButtonLink>
    </div>
  )
}
