import { NextResponse } from 'next/server';
import { endSession } from '../../../lib/session';

export async function POST(request: Request) {
  const url = new URL(request.url);
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || url.protocol.replace(':', '');
  const host = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() || request.headers.get('host') || url.host;
  const origin = `${proto}://${host}`;
  const reqOrigin = request.headers.get('origin');
  if (reqOrigin && reqOrigin !== origin && reqOrigin !== url.origin) {
    return new Response('Forbidden', { status: 403 });
  }
  await endSession();
  return NextResponse.redirect(new URL('/login', origin), 303);
}
