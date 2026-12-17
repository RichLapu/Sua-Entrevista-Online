import { createEvaluateHandler } from '@/lib/server/handlers'

/** Avalia uma resposta aberta (ou de aprofundamento). Stateless: não guarda nem loga conteúdo. */
export const maxDuration = 60

export const POST = createEvaluateHandler()
