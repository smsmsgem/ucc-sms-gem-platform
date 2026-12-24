import { NextResponse } from 'next/server';
import { endSession } from '../../../lib/session';

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  if (request.headers.get('origin') !== origin) return new Response('Forbidden', { status: 403 });
  await endSession();
  return NextResponse.redirect(new URL('/login', origin), 303);
}
