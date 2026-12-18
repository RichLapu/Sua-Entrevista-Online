import { SampleFeedback } from '@/components/marketing/sample-feedback'
import { ButtonLink } from '@/components/ui/button'
import { t } from '@/lib/i18n'

/** Destaca a palavra-chave do slogan sem mudar o texto (o nome acessível do h1 continua igual). */
function Tagline() {
  const word = t.home.taglineHighlight
  const at = t.app.tagline.indexOf(word)
  if (at === -1) return t.app.tagline
  return (
    <>
      {t.app.tagline.slice(0, at)}
      <span className="text-accent [text-shadow:0_0_40px_var(--glow-strong)]">{word}</span>
      {t.app.tagline.slice(at + word.length)}
    </>
  )
}

export default function HomePage() {
  return (
    <div className="relative isolate flex-1 overflow-hidden">
      {/* Brilho de fundo: decorativo, some na impressão e no tema claro fica bem mais suave. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(650px_420px_at_78%_30%,var(--glow),transparent_70%),radial-gradient(420px_300px_at_5%_100%,var(--glow),transparent_70%)] print:hidden"
      />

      <div className="mx-auto grid w-full max-w-page gap-12 px-5 pt-12 pb-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pt-20 lg:pb-24">
        <section className="lg:col-span-7">
          <p className="inline-flex items-center gap-2 rounded-full border border-rule bg-accent-soft/40 px-3.5 py-1.5 text-xs font-medium text-ink-2">
            <span aria-hidden className="size-1.5 rounded-full bg-accent shadow-glow" />
            {t.home.eyebrow}
          </p>
          <h1 className="mt-6 text-[clamp(2.5rem,6.2vw,4.25rem)] leading-[1.02] font-bold">
            <Tagline />
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg text-ink-2">{t.home.lede}</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <ButtonLink href="/setup" size="lg">
              {t.home.cta}
              <span aria-hidden>→</span>
            </ButtonLink>
            <ButtonLink href="#exemplo" variant="secondary" size="lg">
              {t.home.seeSample}
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm text-ink-3">{t.home.ctaHint}</p>
        </section>

        <div id="exemplo" className="scroll-mt-8 lg:col-span-5">
          <SampleFeedback />
        </div>

        <ul className="grid gap-4 sm:grid-cols-3 lg:col-span-12">
          {t.home.points.map((p) => (
            <li
              key={p.title}
              className="rounded-lg border border-rule bg-surface/70 p-5 text-sm text-ink-2 transition-[border-color,transform] hover:-translate-y-0.5 hover:border-rule-strong"
            >
              <strong className="mb-1 block font-display text-xl font-semibold text-ink">
                {p.title}
              </strong>
              {p.body}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
