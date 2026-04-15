import { UserRole } from '@prisma/client'
import { NextResponse } from 'next/server'
import { getSession } from './auth'

export async function requireSession() {
  const session = await getSession()
  if (!session) {
    return {
      error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
      session: null,
    }
  }

  return { session, error: null }
}

export async function requireRole(role: UserRole) {
  const result = await requireSession()
  if (result.error) {
    return result
  }

  if (result.session?.role !== role) {
    return {
      error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
      session: null,
    }
  }

  return result
}
