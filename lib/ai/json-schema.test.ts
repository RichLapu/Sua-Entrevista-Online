import { describe, expect, it } from 'vitest'
import { toProviderSchema } from './json-schema'
import { RawEvaluation, RawGeneration } from './output-schemas'

const ALLOWED = new Set([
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

function collectKeys(
  node: unknown,
  out = new Set<string>(),
  insideProperties = false,
): Set<string> {
  if (Array.isArray(node)) node.forEach((n) => collectKeys(n, out))
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (!insideProperties) out.add(k)
      collectKeys(v, out, !insideProperties && k === 'properties')
    }
  }
  return out
}

describe('toProviderSchema', () => {
  it.each([
    ['geração', RawGeneration],
    ['avaliação', RawEvaluation],
  ])('o schema de %s só usa palavras-chave aceitas pelo Gemini', (_name, schema) => {
    const keys = collectKeys(toProviderSchema(schema))
    expect([...keys].filter((k) => !ALLOWED.has(k))).toEqual([])
  })

  it('preserva nomes de campo, obrigatórios, enums e descrições', () => {
    const schema = toProviderSchema(RawGeneration) as {
      required: string[]
      properties: Record<string, { enum?: string[]; description?: string }>
    }
    expect(schema.required).toEqual(['status', 'clarification', 'questions'])
    expect(schema.properties.status?.enum).toEqual(['ok', 'needs_clarification'])
    expect(schema.properties.status?.description).toContain('needs_clarification')
  })
})
