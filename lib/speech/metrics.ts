import type { Language } from '@/lib/schemas'

/**
 * Métricas de uma resposta falada, calculadas só no navegador a partir da transcrição.
 * Não é avaliação de conteúdo: só ritmo e vícios de linguagem, para treinar a fala.
 */

/** Vícios comuns por idioma. Palavras com uso legítimo frequente ("então", "assim") ficam de fora. */
const FILLERS: Record<Language, string[]> = {
  'pt-BR': ['tipo assim', 'meio que', 'sabe', 'tipo', 'né', 'aí', 'hum', 'hã', 'éé'],
  en: ['you know', 'i mean', 'kind of', 'sort of', 'like', 'um', 'uh', 'basically', 'actually'],
  es: ['o sea', 'este', 'pues', 'bueno', 'eh', 'em', 'tipo'],
}

/** Faixa confortável de fala em entrevista, em palavras por minuto. */
export const PACE = { slow: 110, fast: 170 } as const

export type Pace = 'slow' | 'good' | 'fast'

export type SpeechMetrics = {
  seconds: number
  words: number
  wordsPerMinute: number
  pace: Pace
  /** Vícios encontrados, do mais frequente ao menos. */
  fillers: { word: string; count: number }[]
  fillerCount: number
}

function normalize(text: string): string {
  return ` ${text
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/(\p{L})\1{2,}/gu, '$1$1') // "ééé" → "éé"
    .replace(/\s+/g, ' ')
    .trim()} `
}

export function speechMetrics(text: string, seconds: number, language: Language): SpeechMetrics {
  let rest = normalize(text)
  const words = rest.trim() ? rest.trim().split(' ').length : 0
  const fillers: { word: string; count: number }[] = []
  // Expressões mais longas primeiro, para "tipo assim" não contar também como "tipo".
  for (const filler of [...FILLERS[language]].sort((a, b) => b.length - a.length)) {
    const pattern = ` ${filler} `
    let count = 0
    while (rest.includes(pattern)) {
      rest = rest.replace(pattern, ' ')
      count++
    }
    if (count > 0) fillers.push({ word: filler, count })
  }
  fillers.sort((a, b) => b.count - a.count)

  const minutes = seconds / 60
  const wordsPerMinute = minutes > 0 ? Math.round(words / minutes) : 0
  const pace: Pace =
    wordsPerMinute === 0 || wordsPerMinute < PACE.slow
      ? 'slow'
      : wordsPerMinute > PACE.fast
        ? 'fast'
        : 'good'

  return {
    seconds: Math.round(seconds),
    words,
    wordsPerMinute,
    pace,
    fillers,
    fillerCount: fillers.reduce((n, f) => n + f.count, 0),
  }
}

/** Código de idioma do reconhecimento de voz do navegador. */
export const SPEECH_LANG: Record<Language, string> = {
  'pt-BR': 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
}
