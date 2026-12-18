import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Field, Input, Textarea } from '@/components/ui/field'
import { Notice } from '@/components/ui/notice'
import { ProgressTicks } from '@/components/ui/progress-ticks'
import { t } from '@/lib/i18n'
import { LEVELS } from '@/lib/schemas'

export const metadata: Metadata = {
  title: 'Guia visual',
  robots: { index: false },
}

const COLOR_GROUPS: { title: string; tokens: [name: string, use: string][] }[] = [
  {
    title: 'Superfícies',
    tokens: [
      ['paper', 'Fundo da página'],
      ['surface', 'Cartões e campos'],
      ['sunken', 'Hover e áreas recuadas'],
      ['rule', 'Divisórias'],
      ['rule-strong', 'Borda de campos (3:1)'],
    ],
  },
  {
    title: 'Tinta',
    tokens: [
      ['ink', 'Texto principal'],
      ['ink-2', 'Texto secundário'],
      ['ink-3', 'Legendas e metadados'],
    ],
  },
  {
    title: 'Destaque e estados',
    tokens: [
      ['accent', 'Ação principal, foco, marca'],
      ['accent-soft', 'Seleção'],
      ['success', 'Acerto'],
      ['warning', 'Atenção'],
      ['danger', 'Erro'],
    ],
  },
]

const TYPE_SCALE: [cls: string, label: string, sample: string, display: boolean][] = [
  ['text-4xl', '4xl · 49px', 'Treine a entrevista', true],
  ['text-3xl', '3xl · 39px', 'Resultado do teste', true],
  ['text-2xl', '2xl · 31px', 'Questão 3 de 10', true],
  ['text-xl', 'xl · 25px', 'Pontos a melhorar', true],
  ['text-lg', 'lg · 20px', 'Texto de abertura, mais solto.', false],
  ['text-base', 'base · 17px', 'Corpo e respostas longas: 17px com entrelinha de 1,65.', false],
  ['text-sm', 'sm · 15px', 'Rótulos, botões e dicas.', false],
  ['text-xs', 'xs · 13px', 'Metadados e legendas.', false],
]

export default function DesignPage() {
  return (
    <div className="mx-auto w-full max-w-page px-5 py-14 sm:px-8 lg:py-20">
      <header className="max-w-prose">
        <p className="text-sm font-semibold text-accent">Guia visual · Fase 1</p>
        <h1 className="mt-3 text-3xl font-semibold">Brasa: escuro, com um destaque que brilha.</h1>
        <p className="mt-5 text-lg text-ink-2">
          Brasa: fundo quase preto, texto claro e um único destaque laranja que brilha, só no que
          pede ação ou atenção. Títulos em uma grotesca geométrica (Space Grotesk), texto em uma
          sans muito legível (Inter). Cantos macios e um brilho laranja no que é principal.
        </p>
      </header>

      <Section
        title="Cores"
        note="Troque o tema no topo para ver o modo claro. Todos os pares de texto passam AA, verificado em teste automatizado."
      >
        <div className="grid gap-10 md:grid-cols-3">
          {COLOR_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm font-semibold font-sans tracking-normal">{group.title}</h3>
              <ul className="mt-4 flex flex-col gap-3">
                {group.tokens.map(([name, use]) => (
                  <li key={name} className="flex items-center gap-3">
                    <span
                      className="size-10 shrink-0 rounded-md border border-rule"
                      style={{ background: `var(--${name})` }}
                    />
                    <span className="text-sm">
                      <code className="font-mono text-xs">{name}</code>
                      <span className="block text-ink-2">{use}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Tipografia"
        note="Escala de razão ~1,25 sobre corpo de 17px. Serifa só em títulos e números de destaque."
      >
        <ul className="divide-y divide-rule">
          {TYPE_SCALE.map(([cls, label, sample, display]) => (
            <li key={cls} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:items-baseline">
              <span className="font-mono text-xs text-ink-3">{label}</span>
              <span className={`${cls} ${display ? 'font-display font-semibold' : ''}`}>
                {sample}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Espaço, cantos e movimento"
        note="Grade de 4px (escala do Tailwind). Página com 72rem no máximo; texto corrido com 40rem."
      >
        <div className="grid gap-8 sm:grid-cols-3">
          <Spec label="Cantos">
            <div className="flex items-end gap-3">
              {[
                ['rounded-sm', '3px'],
                ['rounded-md', '5px'],
                ['rounded-lg', '8px'],
              ].map(([cls, px]) => (
                <div key={cls} className="text-center text-xs text-ink-3">
                  <div className={`size-14 border border-rule-strong bg-surface ${cls}`} />
                  <span className="mt-1 block">{px}</span>
                </div>
              ))}
            </div>
          </Spec>
          <Spec label="Elevação">
            <p className="text-sm text-ink-2">
              Filetes de 1px (<code className="font-mono text-xs">rule</code>) separam conteúdo. Uma
              única sombra, só para o que flutua (menus, diálogos).
            </p>
          </Spec>
          <Spec label="Movimento">
            <p className="text-sm text-ink-2">
              140ms, curva suave de saída. Só em hover, foco e troca de estado. Tudo desligado com{' '}
              <code className="font-mono text-xs">prefers-reduced-motion</code>.
            </p>
          </Spec>
        </div>
      </Section>

      <Section
        title="Componentes"
        note="Exemplos estáticos. O comportamento completo chega com as telas."
      >
        <div className="grid gap-12 lg:grid-cols-2">
          <Spec label="Botões">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Montar meu teste</Button>
              <Button variant="secondary">Tentar de novo</Button>
              <Button variant="quiet">Pular por enquanto</Button>
              <Button disabled>Enviando…</Button>
            </div>
          </Spec>

          <Spec label="Vaga com sugestões">
            <Field
              label="Qual vaga você quer treinar?"
              hint="Escreva do seu jeito. Funciona para qualquer área."
            >
              {(props) => (
                <Input
                  {...props}
                  placeholder="Ex.: Auxiliar de Contabilidade, Enfermeiro, Vendedor"
                />
              )}
            </Field>
            <div className="mt-3 flex flex-wrap gap-2">
              {t.roleSuggestions.slice(0, 5).map((role, i) => (
                <Chip key={role} selected={i === 0}>
                  {role}
                </Chip>
              ))}
            </div>
          </Spec>

          <Spec label="Seleção de nível">
            <fieldset>
              <legend className="sr-only">Nível da vaga</legend>
              <div className="flex flex-col divide-y divide-rule rounded-lg border border-rule bg-surface">
                {LEVELS.slice(0, 3).map((level, i) => (
                  <label
                    key={level}
                    className="flex cursor-pointer items-start gap-3 px-4 py-3.5 transition-colors hover:bg-paper has-checked:bg-accent-soft"
                  >
                    <input
                      type="radio"
                      name="level-demo"
                      defaultChecked={i === 1}
                      className="mt-1.5 accent-accent"
                    />
                    <span>
                      <span className="block font-semibold">{t.levels[level].label}</span>
                      <span className="block text-sm text-ink-2">{t.levels[level].hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Spec>

          <Spec label="Alternativas do quiz (após responder)">
            <ul className="flex flex-col gap-2">
              <Option state="correct" letter="A">
                Extrato bancário
              </Option>
              <Option state="wrong" letter="B">
                Balanço patrimonial
              </Option>
              <Option state="idle" letter="C">
                Nota fiscal de serviço
              </Option>
            </ul>
          </Spec>

          <Spec label="Resposta aberta">
            <Field label="Sua resposta" hint="Pense em voz alta. Exemplos concretos contam pontos.">
              {(props) => (
                <Textarea
                  {...props}
                  defaultValue="Primeiro eu confirmaria se a tarifa é recorrente..."
                />
              )}
            </Field>
            <p className="mt-2 text-xs text-ink-3">Salvo neste navegador às 14:32</p>
          </Spec>

          <Spec label="Progresso e carregamento">
            <ProgressTicks
              states={['answered', 'answered', 'skipped', 'empty', 'empty', 'empty']}
              current={3}
              label="Questão 4 de 6. 2 respondidas, 1 pulada."
            />
            <p className="mt-2 text-xs text-ink-3">Questão 4 de 6</p>
            <div className="mt-6 flex items-center gap-3 text-sm text-ink-2">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
                <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
              </span>
              Montando perguntas para Auxiliar de Contabilidade Júnior…
            </div>
          </Spec>

          <Spec label="Avisos">
            <div className="flex flex-col gap-3">
              <Notice
                tone="warning"
                title="Muita gente usando agora"
                action={<Button variant="secondary">Tentar de novo</Button>}
              >
                O limite gratuito da IA foi atingido. Suas respostas estão salvas.
              </Notice>
              <Notice tone="success" title="Avaliação pronta">
                Role para ver o retorno da questão 2.
              </Notice>
            </div>
          </Spec>
        </div>
      </Section>
    </div>
  )
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="mt-20 grid gap-8 border-t border-rule pt-8 lg:grid-cols-12">
      <div className="lg:col-span-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-ink-2">{note}</p>
      </div>
      <div className="lg:col-span-9">{children}</div>
    </section>
  )
}

function Spec({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-xs font-semibold tracking-[0.08em] text-ink-3 uppercase">{label}</p>
      {children}
    </div>
  )
}

function Option({
  state,
  letter,
  children,
}: {
  state: 'correct' | 'wrong' | 'idle'
  letter: string
  children: ReactNode
}) {
  const styles = {
    correct: 'border-success bg-success-soft',
    wrong: 'border-danger bg-danger-soft',
    idle: 'border-rule bg-surface text-ink-2',
  }[state]
  const label = { correct: 'Correta', wrong: 'Sua resposta', idle: null }[state]
  return (
    <li className={`flex items-center gap-3 rounded-md border px-4 py-3 ${styles}`}>
      <span className="font-mono text-xs text-ink-3">{letter}</span>
      <span className="flex-1">{children}</span>
      {label && (
        <span
          className={`text-xs font-semibold ${state === 'correct' ? 'text-success' : 'text-danger'}`}
        >
          {label}
        </span>
      )}
    </li>
  )
}
