import { t } from '@/lib/i18n'
import type { Rubric } from '@/lib/schemas'

const rubric: Rubric = { correctness: 4, depth: 3, clarity: 5, examples: 2, levelFit: 4 }

/**
 * Amostra estática do que a pessoa recebe depois de responder.
 * Mostra o produto em vez de prometer com adjetivos.
 */
export function SampleFeedback() {
  return (
    <figure className="relative rounded-lg border border-rule bg-surface/85 p-6 shadow-float backdrop-blur-sm sm:p-7">
      <figcaption className="text-xs font-semibold tracking-[0.08em] text-ink-3 uppercase">
        Exemplo de retorno · Auxiliar de Contabilidade · Júnior
      </figcaption>

      <p className="mt-4 font-display text-lg leading-snug font-medium">
        “O extrato mostra uma tarifa que não está no razão. O que você faz antes de fechar a
        conciliação?”
      </p>

      <div className="mt-5 flex items-baseline gap-3 border-t border-rule pt-5">
        <span className="font-display text-5xl font-bold tracking-tight text-accent">
          7,5<span className="text-xl font-medium text-ink-3">/10</span>
        </span>
        <span className="text-sm text-ink-2">Correta, mas sem exemplo concreto.</span>
      </div>

      <dl className="mt-5 grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2.5 text-sm">
        {(Object.keys(rubric) as (keyof Rubric)[]).map((key) => (
          <div key={key} className="contents">
            <dt className="text-ink-2">{t.rubric[key]}</dt>
            <dd className="h-2 w-32 overflow-hidden rounded-full bg-sunken sm:w-40">
              <span className="sr-only">{`${rubric[key]} de 5`}</span>
              <span
                aria-hidden
                className="block h-full rounded-full bg-gradient-to-r from-accent/50 to-accent"
                style={{ width: `${rubric[key] * 20}%` }}
              />
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 rounded-md border border-rule bg-sunken/60 p-4">
        <p className="text-sm font-semibold text-accent">Para melhorar</p>
        <p className="mt-1 text-sm text-ink-2">
          Diga como você registraria a tarifa (conta de despesas bancárias) e em que momento, em vez
          de só “ajustar o razão”.
        </p>
      </div>
    </figure>
  )
}
