import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { archiveDirectory } from '../../../lib/original-planner';
import { isPlannerBundle, plannerBundle } from '../../../lib/planner-assets';

const assets = new Map([
  ['apple-touch-icon.png', 'image/png'], ['icon-192.png', 'image/png'], ['icon-512.png', 'image/png'],
  ['icon.svg', 'image/svg+xml'], ['manifest.webmanifest', 'application/manifest+json'],
]);

export async function GET(request: Request, { params }: { params: Promise<{ asset: string }> }) {
  const { asset } = await params;
  if (isPlannerBundle(asset)) {
    const bundle = await plannerBundle(asset);
    const version = new URL(request.url).searchParams.get("v");
    return new Response(bundle.body, { headers: { "Content-Type": bundle.type, "Cache-Control": version === bundle.hash ? "public, max-age=31536000, immutable" : "no-cache", "ETag": `"${bundle.hash}"` } });
  }
  const type = assets.get(asset);
  if (!type) return new Response(null, { status: 404 });
  const file = await readFile(join(archiveDirectory, asset));
  const result = asset === 'manifest.webmanifest'
    ? JSON.stringify({ ...JSON.parse(file.toString()), id: '/planner', start_url: '/planner', scope: '/planner' })
    : Uint8Array.from(file);
  return new Response(result, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' } });
}
