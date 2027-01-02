import type { NextConfig } from 'next';

const isPreviewSandbox = !process.env.VERCEL && !process.env.DATABASE_URL;
const baseCsp = isPreviewSandbox
  ? "object-src 'none'; base-uri 'self'; form-action 'self'"
  : "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'";

const config: NextConfig = {
  ...(process.env.VERCEL ? {} : { output: 'standalone' }),
  allowedDevOrigins: [
    '**.run.app',
    '*.run.app',
    'aistudio.google.com',
    '**.google.com',
    '127.0.0.1',
  ],
  experimental: {
    serverActions: {
      bodySizeLimit: '4mb',
      allowedOrigins: ['**.run.app', '*.run.app', 'localhost:3000', '127.0.0.1:3000'],
    },
  },
  serverExternalPackages: ['@electric-sql/pglite', '@node-rs/argon2', 'pg', 'pdf-parse', 'pdfkit'],
  outputFileTracingIncludes: {
    '/*': ['./db/*.sql', './node_modules/pdf-parse/dist/worker/**/*', './node_modules/@napi-rs/canvas*/**/*'],
    '/admin/assessments/*/pdf': ['./assets/report-fonts/*.ttf', './node_modules/pdfkit/js/data/**/*'],
    '/planner': ['./reference/original/index.html', './lib/planner-polish.css', './lib/planner-home.css', './lib/planner-home.js', './lib/planner-theme.js', './lib/planner-checkin.js', './lib/planner-ink.js', './lib/planner-ink.css'],
    '/planner/*': ['./reference/original/*.png', './reference/original/icon.svg', './reference/original/manifest.webmanifest', './lib/planner-*.js', './lib/planner-*.css'],
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
      ],
    }, {
      source: '/saint-alice-sw.js',
      headers: [
        { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate' },
      ],
    }, {
      source: '/((?!planner(?:/|$)).*)',
      headers: [{ key: 'Content-Security-Policy', value: baseCsp }],
    }];
  },
};

export default config;
