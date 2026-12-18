'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

/** O mínimo da Web Speech API que usamos (os tipos não vêm no lib.dom de todo TypeScript). */
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } }
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> }
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: RecognitionEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor
    webkitSpeechRecognition?: RecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

const noop = () => () => {}

export type DictationError = 'denied' | 'no-mic' | 'failed'

/**
 * Ditado pelo microfone. O texto final de cada trecho vai para `onFinal`; o trecho ainda em
 * reconhecimento fica em `interim`. Conta o tempo em que o microfone ficou ligado, para as
 * métricas de fala. Navegadores sem a API (Firefox) recebem `supported: false`.
 */
export function useDictation({ lang, onFinal }: { lang: string; onFinal: (text: string) => void }) {
  // Servidor e primeira pintura: sem suporte; depois, o que o navegador oferece.
  const supported = useSyncExternalStore(
    noop,
    () => Boolean(recognitionCtor()),
    () => false,
  )
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<DictationError | null>(null)
  const [seconds, setSeconds] = useState(0)

  const recognition = useRef<Recognition | null>(null)
  const wanted = useRef(false)
  const startedAt = useRef<number | null>(null)
  const accumulated = useRef(0)
  const onFinalRef = useRef(onFinal)
  useEffect(() => {
    onFinalRef.current = onFinal
  })

  const closeClock = useCallback(() => {
    if (startedAt.current !== null) {
      accumulated.current += (Date.now() - startedAt.current) / 1000
      startedAt.current = null
      setSeconds(accumulated.current)
    }
  }, [])

  const stop = useCallback(() => {
    wanted.current = false
    recognition.current?.stop()
    closeClock()
    setListening(false)
    setInterim('')
  }, [closeClock])

  const start = useCallback(() => {
    const Ctor = recognitionCtor()
    if (!Ctor || wanted.current) return
    const rec = new Ctor()
    rec.lang = lang
    rec.continuous = true
    rec.interimResults = true
    rec.onresult = (e) => {
      let pending = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i]
        if (!result) continue
        const text = result[0].transcript.trim()
        if (result.isFinal) {
          if (text) onFinalRef.current(text)
        } else {
          pending += `${result[0].transcript}`
        }
      }
      setInterim(pending.trim())
    }
    rec.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      setError(
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? 'denied'
          : e.error === 'audio-capture'
            ? 'no-mic'
            : 'failed',
      )
      stop()
    }
    // O Chrome encerra depois de um silêncio: se a pessoa não pediu para parar, retoma.
    rec.onend = () => {
      if (wanted.current) {
        try {
          rec.start()
          return
        } catch {
          // segue para o encerramento
        }
      }
      closeClock()
      setListening(false)
      setInterim('')
    }
    recognition.current = rec
    wanted.current = true
    setError(null)
    try {
      rec.start()
      startedAt.current = Date.now()
      setListening(true)
    } catch {
      wanted.current = false
      setError('failed')
    }
  }, [lang, stop, closeClock])

  // Relógio da tela enquanto fala; o valor exato vem de closeClock ao parar.
  useEffect(() => {
    if (!listening) return
    const id = setInterval(() => {
      if (startedAt.current !== null) {
        setSeconds(accumulated.current + (Date.now() - startedAt.current) / 1000)
      }
    }, 500)
    return () => clearInterval(id)
  }, [listening])

  // Sair da questão desliga o microfone.
  useEffect(
    () => () => {
      wanted.current = false
      recognition.current?.abort()
    },
    [],
  )

  return { supported, listening, interim, error, seconds, start, stop }
}
