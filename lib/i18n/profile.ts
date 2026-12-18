import type { Level } from '@/lib/schemas'
import { t } from '.'

/**
 * Cargo e nível para exibir. Só faltam antes da geração, quando a IA ainda vai
 * identificá-los no anúncio colado.
 */
export function roleLabel(role: string | undefined): string {
  return role ?? t.setup.roleFromPosting
}

export function levelLabel(level: Level | undefined): string {
  return level ? t.levels[level].label : t.setup.levelFromPosting
}
