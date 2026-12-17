import type { NextConfig } from 'next'
import { securityHeaders } from './lib/security/csp'

const dev = process.env.NODE_ENV === 'development'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders({ dev }),
      },
    ]
  },
}

export default nextConfig
