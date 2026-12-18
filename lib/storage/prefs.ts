import { type TestSetup, TestSetupFields } from '@/lib/schemas'
import { KEY_PREFIX, browserStorage } from './kv'

/** Última configuração usada: o setup começa preenchido com ela. */
export const LAST_CONFIG_KEY = `${KEY_PREFIX}last-config`

/** Leitura tolerante: cargo e nível podem faltar quando o último teste veio de um anúncio. */
export function readLastConfig(): TestSetup | null {
  const raw = browserStorage('local')?.getItem(LAST_CONFIG_KEY)
  if (!raw) return null
  try {
    const parsed = TestSetupFields.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/** Anúncio e currículo valem só para aquele teste: não voltam preenchidos no próximo. */
export function saveLastConfig(config: TestSetup) {
  const rest: TestSetup = { ...config }
  delete rest.jobPosting
  delete rest.resume
  try {
    browserStorage('local')?.setItem(LAST_CONFIG_KEY, JSON.stringify(rest))
  } catch {
    // Preferência é conveniência: falhar aqui não atrapalha nada.
  }
}
