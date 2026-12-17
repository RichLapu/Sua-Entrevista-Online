'use client'

import { locale, t } from '@/lib/i18n'

/**
 * Último recurso: o layout raiz falhou. Documento próprio, sem o CSS global,
 * então o estilo é mínimo e inline (cores do tema claro, contraste AA).
 */
export default function GlobalError({
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return (
    <html lang={locale}>
      <body
        style={{
          margin: 0,
          background: '#f5f1e8',
          color: '#1e1a15',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <title>{t.crash.eyebrow}</title>
        <main style={{ maxWidth: '36rem', margin: '0 auto', padding: '6rem 1.25rem' }} role="alert">
          <h1 style={{ fontSize: '1.5rem' }}>{t.crash.title}</h1>
          <p style={{ color: '#574f45', lineHeight: 1.6 }}>{t.crash.body}</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: '1.5rem',
              padding: '0.6rem 1rem',
              background: '#a3441c',
              color: '#fffbf6',
              border: 0,
              borderRadius: 5,
              cursor: 'pointer',
            }}
          >
            {t.crash.retry}
          </button>
        </main>
      </body>
    </html>
  )
}
