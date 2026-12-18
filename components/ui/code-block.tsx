'use client'

import { useMemo, useState } from 'react'
import { type TokenType, highlight, languageLabel } from '@/lib/code/highlight'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'

export const TOKEN_CLASS: Record<TokenType, string | undefined> = {
  plain: undefined,
  comment: 'text-editor-comment italic',
  string: 'text-editor-string',
  number: 'text-editor-number',
  literal: 'text-editor-number',
  keyword: 'text-editor-keyword',
  type: 'text-editor-type',
}

/** Barra de título do editor: três "luzes" decorativas e o nome da linguagem. */
export function EditorBar({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3 border-b border-editor-rule bg-editor-bar px-3 font-sans text-xs">
      <div className="flex items-center gap-3">
        <span className="flex gap-1.5 print:hidden" aria-hidden>
          <span className="size-2.5 rounded-full bg-editor-rule" />
          <span className="size-2.5 rounded-full bg-editor-rule" />
          <span className="size-2.5 rounded-full bg-editor-rule" />
        </span>
        <span className="font-semibold tracking-[0.04em] text-editor-label">{title}</span>
      </div>
      {children}
    </div>
  )
}

/**
 * Trecho de código como numa IDE: fundo escuro, números de linha, cores de sintaxe e botão
 * de copiar. O código é sempre texto (spans do React), nunca HTML interpretado.
 */
export function CodeBlock({
  code,
  language,
  className,
}: {
  code: string
  language: string
  className?: string
}) {
  const source = code.replace(/\s+$/, '')
  const tokens = useMemo(() => highlight(source, language), [source, language])
  const lineCount = source.split('\n').length
  const label = languageLabel(language)
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle')

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(source)
      setCopy('done')
    } catch {
      setCopy('failed')
    }
    setTimeout(() => setCopy('idle'), 2500)
  }

  return (
    <figure
      className={cn(
        'overflow-hidden rounded-lg border border-editor-rule bg-editor-bg text-editor-text',
        className,
      )}
    >
      <EditorBar title={label}>
        <button
          type="button"
          onClick={onCopy}
          className="rounded-sm px-2 py-1 text-editor-label transition-colors hover:bg-editor-rule hover:text-editor-text print:hidden"
        >
          {copy === 'done' ? t.test.copied : t.test.copyCode}
        </button>
      </EditorBar>
      <span role="status" className="sr-only">
        {copy === 'done' ? t.test.codeCopied : copy === 'failed' ? t.test.copyFailed : ''}
      </span>
      <div
        role="region"
        aria-label={t.test.codeIn(label)}
        tabIndex={0}
        className="flex overflow-x-auto font-mono text-sm leading-6 [tab-size:4] focus-visible:outline-offset-[-2px]"
      >
        <div
          aria-hidden
          className="sticky left-0 shrink-0 border-r border-editor-rule bg-editor-bg py-3 pr-3 pl-4 text-right text-editor-gutter select-none"
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <pre className="flex-1 py-3 pr-5 pl-4">
          <code>
            {tokens.map((token, i) => (
              <span key={i} className={TOKEN_CLASS[token.type]}>
                {token.text}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </figure>
  )
}
