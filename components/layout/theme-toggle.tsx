'use client'

import { useSyncExternalStore } from 'react'
import { t } from '@/lib/i18n'
import { THEME_CHANGE_EVENT, THEME_KEY, type Theme, applyTheme, readTheme } from '@/lib/theme'

const NEXT: Record<Theme, Theme> = { dark: 'light', light: 'dark' }

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => e.key === THEME_KEY && onChange()
  window.addEventListener('storage', onStorage)
  window.addEventListener(THEME_CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(THEME_CHANGE_EVENT, onChange)
  }
}

/** Alterna entre escuro (padrão) e claro. O servidor sempre renderiza o escuro. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'dark' as const)
  const name = t.theme[theme]

  return (
    <button
      type="button"
      onClick={() => {
        applyTheme(NEXT[theme])
        window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
      }}
      aria-label={t.theme.switchTo(name)}
      className="inline-flex h-9 items-center gap-2 rounded-md px-2.5 text-sm text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
    >
      <ThemeIcon theme={theme} />
      <span className="hidden sm:inline">{name}</span>
    </button>
  )
}

function ThemeIcon({ theme }: { theme: Theme }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    'aria-hidden': true,
  } as const
  if (theme === 'light') {
    return (
      <svg {...common}>
        <circle cx="8" cy="8" r="3" />
        <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z" />
    </svg>
  )
}
