'use client'

import { useState } from 'react'
import { type PdfErrorCode, PdfError } from '@/lib/pdf/extract'
import { clipText, redactContacts } from '@/lib/pdf/text'

export type PdfImportState =
  | { status: 'idle' }
  | { status: 'reading' }
  | { status: 'done'; clipped: boolean }
  | { status: 'error'; code: PdfErrorCode }

/** Importa o texto de um PDF para um campo: lê, tira contatos e corta no limite. */
export function usePdfImport({ max, onText }: { max: number; onText: (text: string) => void }) {
  const [state, setState] = useState<PdfImportState>({ status: 'idle' })

  async function importFile(file: File) {
    setState({ status: 'reading' })
    try {
      const { extractPdfText } = await import('@/lib/pdf/extract')
      const { text, clipped } = clipText(redactContacts(await extractPdfText(file)), max)
      onText(text)
      setState({ status: 'done', clipped })
    } catch (error) {
      setState({ status: 'error', code: error instanceof PdfError ? error.code : 'failed' })
    }
  }

  return { state, importFile }
}
