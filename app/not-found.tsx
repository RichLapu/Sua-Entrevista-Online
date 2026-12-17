import { ButtonLink } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-prose px-5 py-24 sm:px-8">
      <p className="text-sm font-semibold text-accent">Página não encontrada</p>
      <h1 className="mt-3 text-2xl font-semibold">Essa página não existe, ou ainda não existe.</h1>
      <p className="mt-4 text-ink-2">
        Se você chegou aqui por um link de teste antigo, ele pode ter sido apagado do histórico
        deste navegador.
      </p>
      <ButtonLink href="/" variant="secondary" className="mt-8">
        Voltar ao início
      </ButtonLink>
    </div>
  )
}
