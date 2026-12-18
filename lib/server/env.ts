import 'server-only'
import type { ModelTier } from '@/lib/ai/provider'

/** Padrões quando as variáveis não estão definidas. Confirme os IDs com `npm run ai:models`. */
export const DEFAULT_MODELS: Record<ModelTier, string> = {
  fast: 'gemini-3.5-flash-lite',
  eval: 'gemini-3.5-flash-lite',
}

export function serverEnv() {
  return {
    apiKey: process.env.GEMINI_API_KEY?.trim() || undefined,
    models: {
      fast: process.env.GEMINI_MODEL_FAST?.trim() || DEFAULT_MODELS.fast,
      eval: process.env.GEMINI_MODEL_EVAL?.trim() || DEFAULT_MODELS.eval,
    } satisfies Record<ModelTier, string>,
    /** Opcional: última tentativa quando o modelo principal falha com 5xx duas vezes. */
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL?.trim() || undefined,
  }
}
