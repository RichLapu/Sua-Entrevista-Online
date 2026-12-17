'use client'

import { useSyncExternalStore } from 'react'
import { t } from '@/lib/i18n'
import { THEME_KEY, type Theme, applyTheme, readTheme } from '@/lib/theme'

const CHANGE_EVENT = 'seo:theme-change'
const NEXT: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' }

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => e.key === THEME_KEY && onChange()
  window.addEventListener('storage', onStorage)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

/** Alterna entre automático, claro e escuro. O servidor sempre renderiza "automático". */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'system' as const)
  const name = t.theme[theme]

  return (
    <button
      type="button"
      onClick={() => {
        applyTheme(NEXT[theme])
        window.dispatchEvent(new Event(CHANGE_EVENT))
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
  if (theme === 'dark') {
    return (
      <svg {...common}>
        <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 2.5v11" />
      <path d="M8 2.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" stroke="none" />
    </svg>
  )
}
