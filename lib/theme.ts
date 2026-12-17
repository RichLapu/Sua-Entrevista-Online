export const THEME_KEY = 'seo:theme'
export const THEMES = ['system', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

/**
 * Roda no <head>, antes da primeira pintura, para evitar o flash do tema errado.
 * String estática (sem dados do usuário): na Fase 4 ela entra na CSP por hash.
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
