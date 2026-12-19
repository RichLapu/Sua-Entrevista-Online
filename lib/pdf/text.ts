/** Pedaço de texto como o pdf.js entrega (só o que usamos). */
export type PdfTextPiece = { str: string; hasEOL?: boolean }

/**
 * Junta os pedaços de texto das páginas num texto corrido: respeita as quebras de linha do PDF,
 * tira espaços repetidos e linhas vazias em excesso. Puro, para testar sem o pdf.js.
 */
export function joinPdfText(pages: PdfTextPiece[][]): string {
  const text = pages
    .map((pieces) => pieces.map((p) => p.str + (p.hasEOL ? '\n' : '')).join(''))
    .join('\n\n')
  return text
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Corta no limite sem partir uma palavra no meio. */
export function clipText(text: string, max: number): { text: string; clipped: boolean } {
  if (text.length <= max) return { text, clipped: false }
  const cut = text.slice(0, max)
  if (/\s/.test(text[max] ?? '')) return { text: cut.trimEnd(), clipped: true }
  const lastBreak = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('\n'))
  return { text: (lastBreak > max / 2 ? cut.slice(0, lastBreak) : cut).trimEnd(), clipped: true }
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g
// Telefones: (11) 91234-5678, +55 11 91234 5678, 11912345678. Exige 10+ dígitos para não pegar anos.
const PHONE = /(?:\+?\d{2}[\s.-]?)?\(?\d{2}\)?[\s.-]?\d{4,5}[\s.-]?\d{4}\b/g

/** Tira e-mail e telefone do texto importado: a IA não precisa deles. */
export function redactContacts(text: string): string {
  return text
    .replace(EMAIL, '')
    .replace(PHONE, (m) => (m.replace(/\D/g, '').length >= 10 ? '' : m))
    .replace(/[ \t]*[|·•][ \t]*(?=[|·•]|$)/gm, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .trim()
}
