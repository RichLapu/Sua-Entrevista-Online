import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Garante WCAG AA dos tokens nos dois temas, lendo direto do globals.css
 * (fonte única de verdade). Texto normal: 4.5:1. Bordas de campos e ícones: 3:1.
 */
const css = readFileSync(fileURLToPath(new URL('../../app/globals.css', import.meta.url)), 'utf8')

function tokensIn(block: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi))
    out[m[1]!] = m[2]!.toLowerCase()
  return out
}

function blockAfter(selector: string): string {
  const start = css.indexOf(selector)
  if (start === -1) throw new Error(`Seletor não encontrado: ${selector}`)
  const open = css.indexOf('{', start)
  return css.slice(open + 1, css.indexOf('}', open))
}

const light = tokensIn(blockAfter(':root {'))
const darkSystem = tokensIn(blockAfter(":root:not([data-theme='light'])"))
const darkForced = tokensIn(blockAfter(":root[data-theme='dark']"))

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

const BACKGROUNDS = ['paper', 'surface', 'sunken']
const TEXT = ['ink', 'ink-2', 'ink-3', 'accent', 'success', 'warning', 'danger']
const PAIRS: [fg: string, bg: string][] = [
  ['on-accent', 'accent'],
  ['accent', 'accent-soft'],
  ['ink', 'accent-soft'],
  ['success', 'success-soft'],
  ['warning', 'warning-soft'],
  ['danger', 'danger-soft'],
]

describe.each([
  ['claro', light],
  ['escuro', darkForced],
])('tema %s', (_name, t) => {
  it('tem todos os tokens', () => {
    for (const k of [...BACKGROUNDS, ...TEXT, ...PAIRS.flat(), 'rule-strong']) {
      expect(t[k], k).toMatch(/^#/)
    }
  })

  it.each(BACKGROUNDS)('texto sobre %s passa AA (4.5:1)', (bg) => {
    for (const fg of TEXT) {
      expect(contrast(t[fg]!, t[bg]!), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('pares de destaque e estados passam AA', () => {
    for (const [fg, bg] of PAIRS) {
      expect(contrast(t[fg]!, t[bg]!), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(BACKGROUNDS)('borda de campo sobre %s passa 3:1', (bg) => {
    expect(contrast(t['rule-strong']!, t[bg]!)).toBeGreaterThanOrEqual(3)
  })
})

it('os dois blocos do tema escuro são idênticos', () => {
  expect(darkSystem).toEqual(darkForced)
})

describe('impressão', () => {
  const print = tokensIn(blockAfter('html:root:root'))
  it('define todos os tokens do tema claro (e os do editor)', () => {
    const themeKeys = Object.keys(print).filter((k) => !k.startsWith('editor-'))
    expect(themeKeys.sort()).toEqual(Object.keys(light).sort())
  })
  it('mantém texto em AA sobre papel branco', () => {
    for (const fg of ['ink', 'ink-2', 'ink-3', 'accent', 'success', 'danger', 'warning'])
      expect(contrast(print[fg]!, print.paper!), fg).toBeGreaterThanOrEqual(4.5)
  })
})

describe.each([
  ['tela', 'html:root {'],
  ['impressão', 'html:root:root {'],
])('editor de código (%s)', (_name, selector) => {
  const e = tokensIn(blockAfter(selector))
  const FG = ['text', 'gutter', 'label', 'comment', 'keyword', 'string', 'number', 'type']

  it('tem todos os tokens', () => {
    for (const k of ['bg', 'bar', ...FG]) expect(e[`editor-${k}`], k).toMatch(/^#/)
  })

  it('texto e cores de sintaxe sobre o fundo passam AA (4.5:1)', () => {
    for (const fg of FG) {
      expect(contrast(e[`editor-${fg}`]!, e['editor-bg']!), fg).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('rótulo e texto da barra passam AA', () => {
    for (const fg of ['text', 'label']) {
      expect(contrast(e[`editor-${fg}`]!, e['editor-bar']!), fg).toBeGreaterThanOrEqual(4.5)
    }
  })
})
