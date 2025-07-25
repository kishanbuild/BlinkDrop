import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // List of static file extensions and paths to exclude from dynamic routing
  const staticFiles = [
    '/favicon.ico',
    '/favicon-16x16.png', 
    '/favicon-32x32.png',
    '/site.webmanifest',
    '/robots.txt',
    '/enc.js',
    '/sitemap.xml',
    '/apple-touch-icon.png',
    '/apple-touch-icon-precomposed.png'
  ]

  const staticExtensions = ['.ico', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.css', '.js', '.json', '.xml', '.txt', '.webmanifest']
  
  // Check if it's a static file by exact path or extension
  const isStaticFile = staticFiles.includes(pathname) || 
                      staticExtensions.some(ext => pathname.toLowerCase().endsWith(ext))

  // If it's a static file, let Next.js handle it normally (don't rewrite to dynamic route)
  if (isStaticFile) {
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
