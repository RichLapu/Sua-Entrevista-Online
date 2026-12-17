import { SESSION_SCHEMA_VERSION } from '@/lib/schemas'

/**
 * Migrações do formato salvo. A chave é a versão de ORIGEM: `MIGRATIONS[1]` leva da v1 para a v2.
 * Ao subir SESSION_SCHEMA_VERSION, adicione aqui a função correspondente e um teste.
 */
export const MIGRATIONS: Record<
  number,
  (data: Record<string, unknown>) => Record<string, unknown>
> = {}

export type MigrationResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; reason: 'future_version' | 'missing_migration' | 'malformed' }

export function migrate(
  data: unknown,
  migrations = MIGRATIONS,
  target = SESSION_SCHEMA_VERSION,
): MigrationResult {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, reason: 'malformed' }
  }
  let current = data as Record<string, unknown>
  let version = current.schemaVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return { ok: false, reason: 'malformed' }
  }
  // Dado salvo por uma versão mais nova do app (ex.: outra aba atualizada). Não mexemos.
  if (version > target) return { ok: false, reason: 'future_version' }

  while (version < target) {
    const step = migrations[version]
    if (!step) return { ok: false, reason: 'missing_migration' }
    current = { ...step(current), schemaVersion: version + 1 }
    version += 1
  }
  return { ok: true, data: current }
}
