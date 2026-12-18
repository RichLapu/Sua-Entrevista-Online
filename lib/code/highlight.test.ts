import { describe, expect, it } from 'vitest'
import { type Token, highlight, languageLabel, toLines } from './highlight'

const of = (tokens: Token[], type: Token['type']) =>
  tokens.filter((t) => t.type === type).map((t) => t.text)

describe('highlight', () => {
  it('reconstrói exatamente o código original', () => {
    const code = 'const a = `x ${1}`; // fim\n/* bloco */ if (a) return "ok"'
    expect(
      highlight(code, 'TypeScript')
        .map((t) => t.text)
        .join(''),
    ).toBe(code)
  })

  it('marca palavras-chave, strings, números, comentários e tipos em JS', () => {
    const tokens = highlight("const total = 42 // soma\nnew Map('x')", 'js')
    expect(of(tokens, 'keyword')).toEqual(['const', 'new'])
    expect(of(tokens, 'number')).toEqual(['42'])
    expect(of(tokens, 'comment')).toEqual(['// soma'])
    expect(of(tokens, 'string')).toEqual(["'x'"])
    expect(of(tokens, 'type')).toEqual(['Map'])
  })

  it('usa # como comentário e aspas triplas em Python', () => {
    const tokens = highlight('def f():\n    """doc"""\n    return None  # nada', 'Python')
    expect(of(tokens, 'keyword')).toEqual(['def', 'return'])
    expect(of(tokens, 'string')).toEqual(['"""doc"""'])
    expect(of(tokens, 'literal')).toEqual(['None'])
    expect(of(tokens, 'comment')).toEqual(['# nada'])
  })

  it('ignora maiúsculas em SQL e reconhece --', () => {
    const tokens = highlight(
      "SELECT nome FROM clientes WHERE id = 7 -- x\nand ativo = 'S'",
      'PostgreSQL',
    )
    expect(of(tokens, 'keyword')).toEqual(['SELECT', 'FROM', 'WHERE', 'and'])
    expect(of(tokens, 'comment')).toEqual(['-- x'])
  })

  it('não confunde número dentro de identificador', () => {
    expect(of(highlight('item2 = x1', 'python'), 'number')).toEqual([])
  })

  it('string sem fechamento não engole as linhas seguintes', () => {
    const tokens = highlight('x = "aberta\ny = 1', 'python')
    expect(of(tokens, 'string')).toEqual(['"aberta'])
    expect(of(tokens, 'number')).toEqual(['1'])
  })

  it('linguagem desconhecida sai sem cores', () => {
    expect(highlight('foo bar', 'Brainfuck')).toEqual([{ type: 'plain', text: 'foo bar' }])
  })
})

describe('languageLabel', () => {
  it('normaliza apelidos e mantém nomes desconhecidos', () => {
    expect(languageLabel('ts')).toBe('TypeScript')
    expect(languageLabel('c#')).toBe('C#')
    expect(languageLabel(' Elixir ')).toBe('Elixir')
  })
})

describe('toLines', () => {
  it('quebra tokens que atravessam linhas e mantém linhas vazias', () => {
    const lines = toLines(highlight('/* a\nb */\n\nx = 1\n', 'js'))
    expect(lines.map((l) => l.map((t) => t.text).join(''))).toEqual([
      '/* a',
      'b */',
      '',
      'x = 1',
      '',
    ])
    expect(lines[1]![0]).toEqual({ type: 'comment', text: 'b */' })
  })
})
