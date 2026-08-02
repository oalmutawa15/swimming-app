import { NextResponse } from 'next/server';

// Protect the owner dashboard with HTTP Basic Auth.
// Set ADMIN_PASSWORD in your env vars; the browser will prompt for it.
// (Username can be anything.) Fails closed if no password is configured.
export const config = { matcher: ['/admin', '/admin/:path*'] };

export function middleware(req) {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) {
    return new NextResponse(
      'Owner dashboard is not configured yet (set ADMIN_PASSWORD).',
      { status: 503 }
    );
  }

  const auth = req.headers.get('authorization') || '';
  const [scheme, encoded] = auth.split(' ');
  if (scheme === 'Basic' && encoded) {
    let decoded = '';
    try {
      decoded = atob(encoded);
    } catch {}
    const idx = decoded.indexOf(':');
    const pw = idx >= 0 ? decoded.slice(idx + 1) : '';
    if (pw === pass) return NextResponse.next();
  }

  return new NextResponse('Authentication required.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Aqua Kids Admin", charset="UTF-8"' },
  });
}
