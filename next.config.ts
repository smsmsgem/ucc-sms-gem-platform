import type { NextConfig } from 'next';

const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  serverExternalPackages: ['@electric-sql/pglite', '@node-rs/argon2', 'pg'],
  outputFileTracingIncludes: {
    '/planner': ['./reference/original/index.html', './lib/planner-polish.css', './lib/planner-home.css', './lib/planner-home.js', './lib/planner-theme.js', './lib/planner-checkin.js'],
    '/planner/*': ['./reference/original/*.png', './reference/original/icon.svg', './reference/original/manifest.webmanifest'],
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
      ],
    }, {
      source: '/((?!planner(?:/|$)).*)',
      headers: [{ key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" }],
    }];
  },
};

export default config;
