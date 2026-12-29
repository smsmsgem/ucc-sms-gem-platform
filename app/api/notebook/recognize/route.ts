import { currentAccount, digest } from '../../../../lib/session';
import { query } from '../../../../lib/db';

const limits = { maxBody: 2_200_000, maxDimension: 2300 };
const reply = (payload: object, status = 200) => Response.json(payload, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

export async function GET() {
  const account = await currentAccount();
  if (!account || account.approval_status !== 'approved') return reply({ error: 'Sign in again.' }, 401);
  return reply({ enabled: process.env.NOTEBOOK_OCR_ENABLED === '1' && Boolean(process.env.GOOGLE_CLOUD_VISION_API_KEY) });
}

export async function POST(request: Request) {
  const account = await currentAccount();
  if (!account || account.approval_status !== 'approved') return reply({ error: 'Sign in again.' }, 401);
  // Route handlers do not inherit Server Actions' origin validation.
  if (request.headers.get('origin') !== new URL(request.url).origin ||
      !request.headers.get('content-type')?.startsWith('application/json')) {
    return reply({ error: 'Invalid request origin or type.' }, 403);
  }
  const apiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY;
  if (process.env.NOTEBOOK_OCR_ENABLED !== '1' || !apiKey) {
    return reply({ error: 'Handwriting recognition has not been enabled by the administrator.' }, 503);
  }
  if (Number(request.headers.get('content-length') || 0) > limits.maxBody) return reply({ error: 'Selection too large.' }, 413);
  const reader = request.body?.getReader();
  if (!reader) return reply({ error: 'Missing image.' }, 400);
  let length = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limits.maxBody) {
      await reader.cancel(); return reply({ error: 'Selection too large; choose fewer strokes.' }, 413);
    }
    chunks.push(value);
  }
  let body: unknown;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { return reply({ error: 'Malformed request.' }, 400); }
  const value = body as { image?: unknown; consent?: unknown };
  if (!value || value.consent !== true || typeof value.image !== 'string' ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(value.image)) {
    return reply({ error: 'Select handwriting and confirm recognition.' }, 400);
  }
  const png = Buffer.from(value.image, 'base64');
  if (png.length < 24 || !png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
      png.toString('ascii',12,16) !== 'IHDR' || png.readUInt32BE(16) > limits.maxDimension ||
      png.readUInt32BE(20) > limits.maxDimension || !png.readUInt32BE(16) || !png.readUInt32BE(20)) {
    return reply({ error: 'Image must be a bounded PNG of the selected ink.' }, 400);
  }

  // Counts attempts, including unsuccessful calls: prevents retries bypassing the budget.
  const month = new Date().toISOString().slice(0,7);
  const day = new Date().toISOString().slice(0,10);
  const maxMonthly = Math.max(1, Math.min(100_000, Number(process.env.NOTEBOOK_OCR_MONTHLY_LIMIT) || 1000));
  const globalBucket = 'notebook-ocr:month:' + month;
  const userBucket = 'notebook-ocr:day:' + day + ':' + digest(account.id);
  const usage = await query<{ bucket: string; attempts: number }>(
    "INSERT INTO auth_buckets AS b (bucket, attempts, expires_at) SELECT key, 1, now() + interval '35 days' FROM unnest($1::text[]) AS key ON CONFLICT (bucket) DO UPDATE SET attempts=LEAST(b.attempts+1,100001) RETURNING bucket,attempts",
    [[globalBucket,userBucket]],
  );
  if (usage.some(row => row.attempts > (row.bucket === globalBucket ? maxMonthly : 30))) {
    return reply({ error: 'Recognition usage limit reached. Your handwriting is still saved.' }, 429);
  }

  try {
    const result = await fetch('https://vision.googleapis.com/v1/images:annotate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey },
      body: JSON.stringify({ requests: [{
        image: { content: value.image },
        features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
        imageContext: { languageHints: ['en'] },
      }] }),
      signal: AbortSignal.timeout(25_000),
      cache: 'no-store',
    });
    if (!result.ok) return reply({ error: 'Recognition provider unavailable. Your original handwriting is safe.' }, 502);
    const response = await result.json() as { responses?: Array<{ error?: object; fullTextAnnotation?: { text?: string } }> };
    const output = response.responses?.[0];
    if (!output || output.error) return reply({ error: 'Could not recognise the selection. Try a smaller area.' }, 502);
    return reply({ text: (output.fullTextAnnotation?.text || '').slice(0, 30000) });
  } catch {
    return reply({ error: 'Recognition failed or timed out. Your handwriting is safe.' }, 502);
  }
}
