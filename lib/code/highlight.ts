/**
 * Destaque de sintaxe leve, sem dependência: comentários, strings, números, palavras-chave,
 * literais e tipos. Não é um parser; basta para ler um trecho curto como numa IDE.
 * Texto desconhecido sai como `plain`, então o pior caso é o código sem cores, nunca errado.
 */
export type TokenType = 'plain' | 'comment' | 'string' | 'number' | 'keyword' | 'literal' | 'type'
export type Token = { type: TokenType; text: string }

type Lang = {
  label: string
  keywords: Set<string>
  literals?: Set<string>
  lineComment?: string[]
  blockComment?: [string, string]
  /** Strings com crase (JS/TS, Go, Kotlin "raw") e aspas triplas (Python). */
  backtick?: boolean
  tripleQuote?: boolean
  caseInsensitive?: boolean
}

const words = (s: string) => new Set(s.split(/\s+/).filter(Boolean))

const C_LIKE_LITERALS = words('true false null')
const JS_KEYWORDS = words(
  'async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield as interface type enum implements private protected public readonly abstract declare namespace keyof satisfies',
)

const LANGS: Record<string, Lang> = {
  javascript: {
    label: 'JavaScript',
    keywords: JS_KEYWORDS,
    literals: words('true false null undefined NaN Infinity'),
    lineComment: ['//'],
    blockComment: ['/*', '*/'],
    backtick: true,
  },
  typescript: {
    label: 'TypeScript',
    keywords: JS_KEYWORDS,
    literals: words('true false null undefined NaN Infinity'),
    lineComment: ['//'],
    blockComment: ['/*', '*/'],
    backtick: true,
  },
  python: {
    label: 'Python',
    keywords: words(
      'and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case self',
    ),
    literals: words('True False None'),
    lineComment: ['#'],
    tripleQuote: true,
  },
  java: {
    label: 'Java',
    keywords: words(
      'abstract assert break case catch class const continue default do else enum extends final finally for if implements import instanceof interface native new package private protected public return static super switch synchronized this throw throws transient try void volatile while var record',
    ),
    literals: C_LIKE_LITERALS,
    lineComment: ['//'],
    blockComment: ['/*', '*/'],
  },
  csharp: {
    label: 'C#',
    keywords: words(
      'abstract as async await base break case catch class const continue default delegate do else enum event explicit extern finally fixed for foreach get set if implicit in interface internal is lock namespace new operator out override params private protected public readonly ref return sealed sizeof static struct switch this throw try typeof unsafe using var virtual void volatile while record init',
    ),
    literals: C_LIKE_LITERALS,
    lineComment: ['//'],
    blockComment: ['/*', '*/'],
  },
  c: {
    label: 'C',
    keywords: words(
      'auto break case const continue default do else enum extern for goto if inline register return sizeof static struct switch typedef union void volatile while include define',
    ),
    literals: words('NULL true false'),
    lineComment: ['//'],
    blockComment: ['/*', '*/'],
  },
  cpp: {
    label: 'C++',
    keywords: words(
      'auto break case catch class const constexpr continue default delete do else enum explicit extern for friend goto if inline namespace new operator private protected public return sizeof static struct switch template this throw try typedef typename union using virtual void volatile while include define',
    ),
    literals: words('nullptr NULL true false'),
    lineComment: ['//'],
    blockComment: ['/*', '*/'],
  },
  go: {
    label: 'Go',
    keywords: words(
      'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var',
    ),
    literals: words('true false nil iota'),
    lineComment: ['//'],
    blockComment: ['/*', '*/'],
    backtick: true,
  },
  rust: {
    label: 'Rust',
    keywords: words(
      'as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while',
    ),
    literals: words('true false None Some Ok Err'),
    lineComment: ['//'],
    blockComment: ['/*', '*/'],
  },
  kotlin: {
    label: 'Kotlin',
    keywords: words(
      'as break class continue do else fun for if in interface is object package return super this throw try typealias val var when while by companion data enum import init internal open override private protected public sealed suspend',
    ),
    literals: C_LIKE_LITERALS,
    lineComment: ['//'],
    blockComment: ['/*', '*/'],
    tripleQuote: true,
  },
  php: {
    label: 'PHP',
    keywords: words(
      'abstract and array as break case catch class clone const continue declare default do echo else elseif empty extends final finally fn for foreach function global if implements include instanceof interface isset list match namespace new or print private protected public readonly require return static switch throw trait try unset use var while yield',
    ),
    literals: words('true false null TRUE FALSE NULL'),
    lineComment: ['//', '#'],
    blockComment: ['/*', '*/'],
  },
  ruby: {
    label: 'Ruby',
    keywords: words(
      'alias and begin break case class def defined? do else elsif end ensure for if in module next not or redo rescue retry return self super then undef unless until when while yield require attr_accessor',
    ),
    literals: words('true false nil'),
    lineComment: ['#'],
  },
  sql: {
    label: 'SQL',
    keywords: words(
      'select from where and or not insert into values update set delete create table alter drop index view join inner left right full outer on as group by order having limit offset distinct union all case when then else end primary key foreign references in is like between exists with returning begin commit rollback transaction asc desc count sum avg min max',
    ),
    literals: words('null true false'),
    lineComment: ['--'],
    blockComment: ['/*', '*/'],
    caseInsensitive: true,
  },
  bash: {
    label: 'Bash',
    keywords: words(
      'if then else elif fi for while until do done case esac in function return local export echo exit set source',
    ),
    lineComment: ['#'],
  },
}

const ALIASES: Record<string, string> = {
  js: 'javascript',
  jsx: 'javascript',
  node: 'javascript',
  'node.js': 'javascript',
  nodejs: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  py: 'python',
  python3: 'python',
  'c#': 'csharp',
  cs: 'csharp',
  '.net': 'csharp',
  'c++': 'cpp',
  golang: 'go',
  rs: 'rust',
  kt: 'kotlin',
  rb: 'ruby',
  shell: 'bash',
  sh: 'bash',
  zsh: 'bash',
  postgresql: 'sql',
  postgres: 'sql',
  mysql: 'sql',
  sqlite: 'sql',
  't-sql': 'sql',
  tsql: 'sql',
  plsql: 'sql',
}

function resolve(language: string): Lang | null {
  const key = language.trim().toLowerCase()
  return LANGS[key] ?? LANGS[ALIASES[key] ?? ''] ?? null
}

/** Nome para o cabeçalho do editor: o canônico, se conhecido; senão, o que o modelo mandou. */
export function languageLabel(language: string): string {
  return resolve(language)?.label ?? language.trim()
}

const NUMBER = /^(?:0x[\da-f_]+|0b[01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:e[+-]?\d+)?)[a-z]*/i
const IDENT = /^[A-Za-z_$][\w$]*\??/
const WORDISH = /[\w$]/

function readString(code: string, i: number, quote: string, multiline: boolean): number {
  let j = i + quote.length
  while (j < code.length) {
    if (code.startsWith(quote, j)) return j + quote.length
    if (code[j] === '\\') j += 2
    else if (code[j] === '\n' && !multiline) return j
    else j++
  }
  return code.length
}

export function highlight(code: string, language: string): Token[] {
  const lang = resolve(language)
  if (!lang) return [{ type: 'plain', text: code }]

  const tokens: Token[] = []
  const push = (type: TokenType, text: string) => {
    const last = tokens.at(-1)
    if (last && last.type === type) last.text += text
    else tokens.push({ type, text })
  }

  let i = 0
  while (i < code.length) {
    const rest = code.slice(i)
    const ch = code[i]!

    const line = lang.lineComment?.find((m) => rest.startsWith(m))
    if (line) {
      const end = code.indexOf('\n', i)
      const stop = end === -1 ? code.length : end
      push('comment', code.slice(i, stop))
      i = stop
      continue
    }
    if (lang.blockComment && rest.startsWith(lang.blockComment[0])) {
      const end = code.indexOf(lang.blockComment[1], i + lang.blockComment[0].length)
      const stop = end === -1 ? code.length : end + lang.blockComment[1].length
      push('comment', code.slice(i, stop))
      i = stop
      continue
    }
    if (lang.tripleQuote && (rest.startsWith('"""') || rest.startsWith("'''"))) {
      const stop = readString(code, i, rest.slice(0, 3), true)
      push('string', code.slice(i, stop))
      i = stop
      continue
    }
    if (ch === '"' || ch === "'" || (ch === '`' && lang.backtick)) {
      const stop = readString(code, i, ch, ch === '`')
      push('string', code.slice(i, stop))
      i = stop
      continue
    }
    const prev = code[i - 1] ?? ''
    if (/\d/.test(ch) && !WORDISH.test(prev)) {
      const match = NUMBER.exec(rest)
      if (match) {
        push('number', match[0])
        i += match[0].length
        continue
      }
    }
    if (/[A-Za-z_$]/.test(ch) && !WORDISH.test(prev)) {
      const word = IDENT.exec(rest)![0]
      const plainWord = word.endsWith('?') && !lang.keywords.has(word) ? word.slice(0, -1) : word
      const lookup = lang.caseInsensitive ? plainWord.toLowerCase() : plainWord
      let type: TokenType = 'plain'
      if (lang.keywords.has(lookup)) type = 'keyword'
      else if (lang.literals?.has(lang.caseInsensitive ? lookup : plainWord)) type = 'literal'
      else if (/^[A-Z][a-z0-9]\w*$/.test(plainWord) && !lang.caseInsensitive) type = 'type'
      push(type, plainWord)
      i += plainWord.length
      continue
    }
    push('plain', ch)
    i++
  }
  return tokens
}

/** Quebra os tokens por linha, para numerar e alinhar cada linha com o campo de texto. */
export function toLines(tokens: Token[]): Token[][] {
  const lines: Token[][] = [[]]
  for (const token of tokens) {
    const parts = token.text.split('\n')
    parts.forEach((text, i) => {
      if (i > 0) lines.push([])
      if (text) lines.at(-1)!.push({ type: token.type, text })
    })
  }
  return lines
}
