/** Junta classes condicionais. Suficiente para o projeto, sem dependência extra. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}
