/**
 * Cabeçalhos de segurança, aplicados a todas as rotas pelo next.config.
 *
 * Limite honesto: o App Router injeta scripts inline (payload RSC) em todo HTML, então
 * `script-src` precisa de 'unsafe-inline'. Nonce exigiria renderização dinâmica em todas as
 * páginas (incompatível com o PPR usado aqui) e hash por página não acompanha o streaming.
 * O que segura XSS de fato: React escapa todo texto, a IA nunca vira HTML e não há
 * `dangerouslySetInnerHTML` com dados. E `connect-src 'self'` impede que um script injetado
 * mande dados (como a chave BYOK) para outro domínio via fetch.
 */
export function contentSecurityPolicy({ dev }: { dev: boolean }) {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ['upgrade-insecure-requests']),
  ].join('; ')
}

export function securityHeaders({ dev }: { dev: boolean }) {
  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy({ dev }) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()',
    },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ]
}
