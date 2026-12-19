import { joinPdfText, type PdfTextPiece } from './text'

/** Currículo é curto: acima disso é quase certo que não é um currículo. */
export const PDF_MAX_BYTES = 5 * 1024 * 1024
export const PDF_MAX_PAGES = 8

export type PdfErrorCode = 'too_big' | 'not_pdf' | 'no_text' | 'failed'

export class PdfError extends Error {
  constructor(readonly code: PdfErrorCode) {
    super(code)
  }
}

/**
 * Lê o texto de um PDF no próprio navegador. O arquivo não sai do aparelho: só o texto
 * extraído vai para o campo, como se a pessoa tivesse colado. O pdf.js é carregado sob demanda.
 */
export async function extractPdfText(file: File): Promise<string> {
  if (file.size > PDF_MAX_BYTES) throw new PdfError('too_big')
  const data = new Uint8Array(await file.arrayBuffer())
  // Assinatura "%PDF": não confiamos só na extensão.
  if (String.fromCharCode(...data.subarray(0, 4)) !== '%PDF') throw new PdfError('not_pdf')

  const pdfjs = await import('pdfjs-dist')
  const worker = new Worker(new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url), {
    type: 'module',
  })
  pdfjs.GlobalWorkerOptions.workerPort = worker
  try {
    const task = pdfjs.getDocument({ data, disableFontFace: true, useSystemFonts: false })
    const doc = await task.promise
    const pages: PdfTextPiece[][] = []
    for (let n = 1; n <= Math.min(doc.numPages, PDF_MAX_PAGES); n++) {
      const content = await (await doc.getPage(n)).getTextContent()
      pages.push(
        content.items.flatMap((i) => ('str' in i ? [{ str: i.str, hasEOL: i.hasEOL }] : [])),
      )
    }
    await task.destroy()
    const text = joinPdfText(pages)
    // PDF escaneado (só imagem) não tem texto: pedimos para colar.
    if (text.replace(/\s/g, '').length < 40) throw new PdfError('no_text')
    return text
  } catch (error) {
    throw error instanceof PdfError ? error : new PdfError('failed')
  } finally {
    worker.terminate()
    pdfjs.GlobalWorkerOptions.workerPort = null
  }
}
