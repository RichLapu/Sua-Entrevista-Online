import { type ZodType, z } from 'zod'

/**
 * Palavras-chave de JSON Schema que mandamos ao Gemini em `responseJsonSchema`. O resto é
 * removido aqui e continua sendo garantido pela validação Zod no servidor.
 *
 * `minItems`/`maxItems` ficam de fora de propósito, embora o SDK os aceite: limites de
 * tamanho em arrays aninhados (questões → alternativas/pontos) fazem os modelos Gemini 3.x
 * recusarem o schema com 400 "too many states for serving". O prompt já pede as
 * quantidades, e o servidor corta o excesso e revalida.
 */
const SUPPORTED = new Set([
  'type',
  'format',
  'title',
  'description',
  'enum',
  'items',
  'prefixItems',
  'minimum',
  'maximum',
  'anyOf',
  'oneOf',
  'properties',
  'additionalProperties',
  'required',
  'propertyOrdering',
])

export function sanitizeJsonSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(sanitizeJsonSchema)
  if (typeof node !== 'object' || node === null) return node

  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(node)) {
    if (!SUPPORTED.has(key)) continue
    if (key === 'properties' && typeof value === 'object' && value !== null) {
      // Em "properties" as chaves são nomes de campo, não palavras-chave: preservamos todas.
      out.properties = Object.fromEntries(
        Object.entries(value).map(([name, schema]) => [name, sanitizeJsonSchema(schema)]),
      )
    } else {
      out[key] = sanitizeJsonSchema(value)
    }
  }
  return out
}

export function toProviderSchema(schema: ZodType): Record<string, unknown> {
  return sanitizeJsonSchema(z.toJSONSchema(schema)) as Record<string, unknown>
}
