/**
 * Às vezes o Gemini devolve texto com entidades HTML ("a&ccedil;&atilde;o" em vez de
 * "ação"). A interface mostra tudo como texto puro, então a entidade apareceria literal.
 * Aqui desfazemos esse escape. É seguro: o React escapa de novo ao renderizar.
 */
const MARKS: Record<string, string> = {
  acute: '\u0301',
  grave: '\u0300',
  circ: '\u0302',
  tilde: '\u0303',
  uml: '\u0308',
  cedil: '\u0327',
  ring: '\u030A',
}

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  laquo: '«',
  raquo: '»',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  ordm: 'º',
  ordf: 'ª',
  deg: '°',
  szlig: 'ß',
}

const ENTITY = /&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]{2,8}));/gi
const LETTER_WITH_MARK = /^([a-z])(acute|grave|circ|tilde|uml|cedil|ring)$/i

function fromCodePoint(n: number): string | null {
  return n > 0 && n <= 0x10ffff && (n < 0xd800 || n > 0xdfff) ? String.fromCodePoint(n) : null
}

export function decodeEntities(text: string): string {
  if (!text.includes('&')) return text
  return text
    .replace(ENTITY, (match, dec?: string, hex?: string, name?: string) => {
      if (dec) return fromCodePoint(Number.parseInt(dec, 10)) ?? match
      if (hex) return fromCodePoint(Number.parseInt(hex, 16)) ?? match
      if (!name) return match
      const named = NAMED[name]
      if (named) return named
      const [, base, mark] = LETTER_WITH_MARK.exec(name) ?? []
      return base && mark ? base + MARKS[mark.toLowerCase()] : match
    })
    .normalize('NFC')
}

/** Aplica `decodeEntities` a todas as strings do JSON, menos aos campos de código. */
export function decodeEntitiesDeep(value: unknown, key?: string): unknown {
  if (typeof value === 'string') return key === 'code' ? value : decodeEntities(value)
  if (Array.isArray(value)) return value.map((item) => decodeEntitiesDeep(item))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decodeEntitiesDeep(v, k)]))
  }
  return value
}
