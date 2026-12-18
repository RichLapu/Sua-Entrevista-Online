import { describe, expect, it } from 'vitest'
import { speechMetrics } from './metrics'

describe('speechMetrics', () => {
  it('conta palavras e calcula o ritmo', () => {
    const text = Array.from({ length: 140 }, () => 'palavra').join(' ')
    const m = speechMetrics(text, 60, 'pt-BR')
    expect(m.words).toBe(140)
    expect(m.wordsPerMinute).toBe(140)
    expect(m.pace).toBe('good')
  })

  it('classifica fala lenta e rápida', () => {
    expect(speechMetrics('uma duas três', 60, 'pt-BR').pace).toBe('slow')
    const fast = Array.from({ length: 200 }, () => 'a').join(' ')
    expect(speechMetrics(fast, 60, 'pt-BR').pace).toBe('fast')
  })

  it('encontra vícios sem contar expressões duas vezes', () => {
    const m = speechMetrics(
      'Então, tipo assim, eu fiz, né? Tipo, aí deu certo, né. Éééé.',
      20,
      'pt-BR',
    )
    expect(m.fillers).toEqual([
      { word: 'né', count: 2 },
      { word: 'tipo assim', count: 1 },
      { word: 'tipo', count: 1 },
      { word: 'aí', count: 1 },
      { word: 'éé', count: 1 },
    ])
    expect(m.fillerCount).toBe(6)
  })

  it('não trata parte de palavra como vício', () => {
    expect(speechMetrics('protótipo naipe saída', 10, 'pt-BR').fillerCount).toBe(0)
  })

  it('usa a lista do idioma', () => {
    expect(speechMetrics('I mean, it was like, um, fine', 10, 'en').fillerCount).toBe(3)
  })
})
