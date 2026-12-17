import { createGenerateHandler } from '@/lib/server/handlers'

/** Gera o teste inteiro em uma chamada. Stateless: não guarda nem loga conteúdo. */
export const maxDuration = 60

export const POST = createGenerateHandler()
