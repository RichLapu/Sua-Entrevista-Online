'use client'

import { useSyncExternalStore } from 'react'

const noop = () => () => {}

/** true só no navegador depois da hidratação. Para UI que depende de localStorage. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
}
