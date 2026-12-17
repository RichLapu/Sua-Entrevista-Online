import { SampleFeedback } from '@/components/marketing/sample-feedback'
import { ButtonLink } from '@/components/ui/button'
import { t } from '@/lib/i18n'

export default function HomePage() {
  return (
    <div className="mx-auto grid w-full max-w-page gap-12 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:py-24">
      <section className="lg:col-span-6 lg:pt-6">
        <p className="text-sm font-semibold text-accent">{t.home.eyebrow}</p>
        <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">{t.app.tagline}</h1>
        <p className="mt-6 max-w-prose text-lg text-ink-2">{t.home.lede}</p>
        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
          <ButtonLink href="/setup" size="lg">
            {t.home.cta}
          </ButtonLink>
          <p className="text-sm text-ink-3">{t.home.ctaHint}</p>
        </div>
        <ul className="mt-12 grid max-w-prose gap-3 border-t border-rule pt-6 text-sm text-ink-2 sm:grid-cols-3">
          {t.home.points.map((p) => (
            <li key={p.title}>
              <strong className="block font-semibold text-ink">{p.title}</strong>
              {p.body}
            </li>
          ))}
        </ul>
      </section>

      <div className="lg:col-span-5 lg:col-start-8">
        <SampleFeedback />
      </div>
    </div>
  )
}
