import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const encoder = new TextEncoder()

async function readSession(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value
  if (!token) return null
  const secret = process.env.JWT_SECRET
  if (!secret) return null

  try {
    const { payload } = await jwtVerify(token, encoder.encode(secret))
    return payload as {
      role: 'CANDIDATE' | 'EMPLOYER'
    }
  } catch {
    return null
  }
}

export async function middleware(request: NextRequest) {
  const session = await readSession(request)
  const path = request.nextUrl.pathname

  const isAuthPage = path.startsWith('/login') || path.startsWith('/register')
  const isProtected =
    path.startsWith('/employer') ||
    path.startsWith('/candidate') ||
    path.startsWith('/invite/')

  if (isAuthPage && session) {
    return NextResponse.redirect(
      new URL(session.role === 'EMPLOYER' ? '/employer' : '/candidate', request.url)
    )
  }

  if (isProtected && !session) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (path.startsWith('/employer') && session?.role !== 'EMPLOYER') {
    return NextResponse.redirect(new URL('/candidate', request.url))
  }

  if (path.startsWith('/candidate') && session?.role !== 'CANDIDATE') {
    return NextResponse.redirect(new URL('/employer', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/login', '/register', '/employer/:path*', '/candidate/:path*', '/invite/:path*'],
}
