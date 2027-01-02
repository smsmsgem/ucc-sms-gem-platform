import { randomBytes } from 'node:crypto';
import { plannerHtml } from '../../lib/original-planner';
import { canAccessAdmin, digest, requireApprovedAccount } from '../../lib/session';

export async function GET() {
  const account = await requireApprovedAccount();
  const nonce = randomBytes(18).toString('base64');
  const html = await plannerHtml({
    namespace: digest(account.id), name: account.display_name, admin: canAccessAdmin(account.role),
  }, nonce);
  const isPreviewSandbox = !process.env.VERCEL && !process.env.DATABASE_URL;
  return new Response(html, { headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'Content-Security-Policy': [
      "default-src 'none'", "object-src 'none'", "base-uri 'none'",
      ...(isPreviewSandbox ? [] : ["frame-ancestors 'none'"]),
      "form-action 'self'", `script-src 'nonce-${nonce}' https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src https://fonts.gstatic.com",
      "img-src 'self' https: data: blob:", "connect-src 'self' https://cdnjs.cloudflare.com",
      "worker-src 'self' blob: https://cdnjs.cloudflare.com", "frame-src 'self' blob: data:",
    ].join('; '),
  } });
}
