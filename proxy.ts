import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Same list as brand-logo-paths.json. The matcher must be an inline literal.
const LOGO_PATHS = new Set([
  '/images/komba-logo.png',
  '/images/komba-logo-gold.png',
  '/images/komba-logo-color.png',
  '/images/komba-logo-gold-pdf.png',
  '/komba-logo-print.png',
  '/logo-resort.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/icon.png',
  '/icon-dark-32x32.png',
  '/icon-light-32x32.png',
  '/apple-icon.png',
])

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  if (!LOGO_PATHS.has(path)) return NextResponse.next()
  const url = request.nextUrl.clone()
  url.pathname = '/api/brand-logo'
  url.searchParams.set('src', path)
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: [
    '/images/komba-logo.png',
    '/images/komba-logo-gold.png',
    '/images/komba-logo-color.png',
    '/images/komba-logo-gold-pdf.png',
    '/komba-logo-print.png',
    '/logo-resort.png',
    '/icon-192.png',
    '/icon-512.png',
    '/icon-maskable-512.png',
    '/icon.png',
    '/icon-dark-32x32.png',
    '/icon-light-32x32.png',
    '/apple-icon.png',
  ],
}
