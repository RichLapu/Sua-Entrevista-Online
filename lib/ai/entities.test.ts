import { describe, expect, it } from 'vitest'
import { decodeEntities, decodeEntitiesDeep } from './entities'

describe('decodeEntities', () => {
  it('desfaz acentos escapados pelo modelo', () => {
    expect(decodeEntities('a&ccedil;&atilde;o e ant&iacute;doto; &Eacute;tica')).toBe(
      'ação e antídoto; Ética',
    )
  })

  it('desfaz entidades numéricas e comuns', () => {
    expect(decodeEntities('&#233; &#xE7; &quot;x&quot; &amp; &lt;b&gt; 5&ordm;')).toBe(
      'é ç "x" & <b> 5º',
    )
  })

  it('deixa intacto o que não é entidade conhecida', () => {
    expect(decodeEntities('R&D, &foo; e &#0; ficam')).toBe('R&D, &foo; e &#0; ficam')
  })
})

describe('decodeEntitiesDeep', () => {
  it('percorre objetos e arrays, mas preserva o campo code', () => {
    const input = {
      prompt: 'Qual a fun&ccedil;&atilde;o?',
      options: [{ text: 'Op&ccedil;&atilde;o' }],
      code: 'if (a &amp;&amp; b) {}',
      score: 3,
      explanation: null,
    }
    expect(decodeEntitiesDeep(input)).toEqual({
      prompt: 'Qual a função?',
      options: [{ text: 'Opção' }],
      code: 'if (a &amp;&amp; b) {}',
      score: 3,
      explanation: null,
    })
  })
})
