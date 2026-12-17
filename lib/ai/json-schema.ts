import { type ZodType, z } from 'zod'

/**
 * Palavras-chave de JSON Schema que o Gemini aceita em `responseJsonSchema`
 * (lista da documentação do SDK @google/genai). O resto é removido aqui e continua
 * sendo garantido pela validação Zod no servidor.
 */
const SUPPORTED = new Set([
  'type',
  'format',
  'title',
  'description',
  'enum',
  'items',
  'prefixItems',
  'minItems',
  'maxItems',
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
