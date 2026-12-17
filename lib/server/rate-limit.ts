import 'server-only'

/**
 * Rate limit BEST-EFFORT, em memória, por instância.
 *
 * Limitação honesta: na Vercel cada requisição pode cair numa instância diferente, e
 * instâncias nascem e morrem. Sem armazenamento compartilhado (proibido neste projeto),
 * este contador NÃO é um limite confiável: só freia rajadas vindas da mesma instância
 * aquecida. A proteção de verdade fica na borda (regra de rate limit do Vercel Firewall,
 * ver README) e no limite da própria chave do Gemini.
 */
export type RateLimiter = (
  key: string,
  now?: number,
) => { ok: true } | { ok: false; retryAfterSeconds: number }

export function createRateLimiter({
  limit,
  windowMs,
}: {
  limit: number
  windowMs: number
}): RateLimiter {
  const hits = new Map<string, number[]>()

  return (key, now = Date.now()) => {
    const windowStart = now - windowMs
    const recent = (hits.get(key) ?? []).filter((t) => t > windowStart)
    if (recent.length >= limit) {
      hits.set(key, recent)
      return {
        ok: false,
        retryAfterSeconds: Math.max(1, Math.ceil((recent[0]! + windowMs - now) / 1000)),
      }
    }
    recent.push(now)
    hits.set(key, recent)
    // Evita crescer sem limite numa instância de vida longa.
    if (hits.size > 5000) {
      for (const [k, times] of hits) if (times.every((t) => t <= windowStart)) hits.delete(k)
    }
    return { ok: true }
  }
}
