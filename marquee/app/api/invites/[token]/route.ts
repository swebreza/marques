import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/route-auth'
import { prisma } from '@/lib/prisma'

type Context = {
  params: Promise<{ token: string }>
}

export async function GET(_request: NextRequest, context: Context) {
  const { session, error } = await requireSession()
  if (error) return error

  const { token } = await context.params
  const invite = await prisma.interviewInvite.findUnique({
    where: { token },
    include: {
      job: true,
    },
  })

  if (!invite) {
    return NextResponse.json({ error: 'Invite not found' }, { status: 404 })
  }

  if (session!.email !== invite.candidateEmail) {
    return NextResponse.json({ error: 'This invite belongs to another email' }, { status: 403 })
  }

  return NextResponse.json({ invite })
}
