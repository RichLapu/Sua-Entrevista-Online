export const THEME_KEY = 'seo:theme'
/** Avisa os componentes da mesma aba que o tema mudou (o evento "storage" só chega às outras). */
export const THEME_CHANGE_EVENT = 'seo:theme-change'
export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

/**
 * Roda no <head>, antes da primeira pintura, para evitar o flash do tema errado.
 * String estática, sem dados do usuário (ver lib/security/csp.ts).
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`

export function readTheme(): Theme {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  try {
    if (theme === 'system') {
      root.removeAttribute('data-theme')
      localStorage.removeItem(THEME_KEY)
    } else {
      root.setAttribute('data-theme', theme)
      localStorage.setItem(THEME_KEY, theme)
    }
  } catch {
    // Storage bloqueado: o tema vale só para esta visita.
  }
}
