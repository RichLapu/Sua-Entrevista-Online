'use client'

import { type ComponentProps, useMemo, useRef } from 'react'
import { highlight, languageLabel, toLines } from '@/lib/code/highlight'
import { cn } from '@/lib/utils/cn'
import { EditorBar, TOKEN_CLASS } from './code-block'

/*
 * Mesma tipografia, espaçamento e quebra de linha no texto colorido e no campo: é isso que
 * mantém os dois alinhados letra a letra. GUTTER é a largura da coluna de números.
 */
const TEXT = 'font-mono text-sm leading-6 whitespace-pre-wrap break-words [tab-size:4]'
const GUTTER = 'pl-14'

/**
 * Campo de resposta no estilo IDE. A pessoa digita num `<textarea>` comum (cursor, seleção,
 * colar, leitor de tela, tudo nativo) com o texto transparente; por baixo, uma cópia
 * colorida e numerada do mesmo texto, escondida das tecnologias assistivas.
 */
export function CodeEditor({
  language,
  value,
  className,
  ...props
}: Omit<ComponentProps<'textarea'>, 'value'> & { language: string; value: string }) {
  const lines = useMemo(() => toLines(highlight(value, language)), [value, language])
  const overlay = useRef<HTMLPreElement>(null)

  return (
    <div className="overflow-hidden rounded-lg border border-editor-rule bg-editor-bg">
      <EditorBar title={languageLabel(language)} />
      <div className="relative">
        <div aria-hidden className="absolute inset-y-0 left-0 w-12 border-r border-editor-rule" />
        <pre
          ref={overlay}
          aria-hidden
          className={cn(
            TEXT,
            'pointer-events-none absolute inset-0 m-0 overflow-hidden py-3 pr-4 text-editor-text',
            props.readOnly && 'opacity-80',
          )}
        >
          {lines.map((tokens, i) => (
            <div key={i} className={cn('relative min-h-6', GUTTER)}>
              <span className="absolute left-0 w-10 text-right text-editor-gutter select-none">
                {i + 1}
              </span>
              {tokens.map((token, j) => (
                <span key={j} className={TOKEN_CLASS[token.type]}>
                  {token.text}
                </span>
              ))}
            </div>
          ))}
        </pre>
        <textarea
          {...props}
          value={value}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onScroll={(e) => {
            if (overlay.current) overlay.current.scrollTop = e.currentTarget.scrollTop
          }}
          className={cn(
            TEXT,
            GUTTER,
            'relative block field-sizing-content min-h-40 w-full resize-y border-0 bg-transparent py-3 pr-4 text-transparent caret-editor-caret selection:bg-editor-keyword/30 selection:text-transparent focus-visible:outline-offset-[-3px]',
            className,
          )}
        />
      </div>
    </div>
  )
}
