import { describe, expect, it } from 'vitest'
import { clipText, joinPdfText, redactContacts } from './text'

describe('joinPdfText', () => {
  it('respeita quebras de linha e separa páginas', () => {
    const text = joinPdfText([
      [{ str: 'Ana  Souza', hasEOL: true }, { str: 'Enfermeira' }],
      [{ str: 'Experiência', hasEOL: true }, { str: ' UBS  Centro ' }],
    ])
    expect(text).toBe('Ana Souza\nEnfermeira\n\nExperiência\nUBS Centro')
  })

  it('tira linhas vazias em excesso', () => {
    expect(
      joinPdfText([
        [
          { str: 'a', hasEOL: true },
          { str: '', hasEOL: true },
          { str: '', hasEOL: true },
          { str: '', hasEOL: true },
          { str: 'b' },
        ],
      ]),
    ).toBe('a\n\nb')
  })
})

describe('clipText', () => {
  it('não mexe em texto curto', () => {
    expect(clipText('abc', 10)).toEqual({ text: 'abc', clipped: false })
  })

  it('corta sem partir palavra', () => {
    const r = clipText('uma frase com várias palavras longas', 17)
    expect(r.clipped).toBe(true)
    expect(r.text).toBe('uma frase com')
  })
})

describe('redactContacts', () => {
  it('tira e-mail e telefone e mantém o resto', () => {
    const text = redactContacts(
      'Ana Souza\nana.souza@mail.com | (11) 91234-5678\nEnfermeira desde 2019, 12 anos de UBS',
    )
    expect(text).not.toMatch(/@|91234/)
    expect(text).toContain('Ana Souza')
    expect(text).toContain('desde 2019, 12 anos')
  })

  it('tira telefone com DDI', () => {
    expect(redactContacts('Contato: +55 11 91234 5678.')).toBe('Contato: .')
  })
})
