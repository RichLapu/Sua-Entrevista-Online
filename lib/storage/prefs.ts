import { TestConfig } from '@/lib/schemas'
import { KEY_PREFIX, browserStorage } from './kv'

/** Última configuração usada: o setup começa preenchido com ela. */
export const LAST_CONFIG_KEY = `${KEY_PREFIX}last-config`

export function readLastConfig(): TestConfig | null {
  const raw = browserStorage('local')?.getItem(LAST_CONFIG_KEY)
  if (!raw) return null
  try {
    const parsed = TestConfig.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/** Anúncio e currículo valem só para aquele teste: não voltam preenchidos no próximo. */
export function saveLastConfig(config: TestConfig) {
  const { jobPosting: _posting, resume: _resume, ...rest } = config
  try {
    browserStorage('local')?.setItem(LAST_CONFIG_KEY, JSON.stringify(rest))
  } catch {
    // Preferência é conveniência: falhar aqui não atrapalha nada.
  }
}
