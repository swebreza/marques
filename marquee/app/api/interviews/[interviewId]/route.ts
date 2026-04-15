import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/route-auth'
import { prisma } from '@/lib/prisma'

type Context = {
  params: Promise<{ interviewId: string }>
}

export async function GET(_request: NextRequest, context: Context) {
  const { session, error } = await requireSession()
  if (error) return error

  const { interviewId } = await context.params
  const interview = await prisma.interview.findUnique({
    where: { id: interviewId },
    include: {
      invite: {
        include: {
          job: {
            include: { organization: true },
          },
        },
      },
      candidate: {
        select: { id: true, name: true, email: true },
      },
      questions: {
        orderBy: { questionNumber: 'asc' },
      },
      answers: {
        orderBy: { questionNumber: 'asc' },
      },
      evaluation: true,
    },
  })

  if (!interview) {
    return NextResponse.json({ error: 'Interview not found' }, { status: 404 })
  }

  const canAccessAsCandidate =
    session!.role === 'CANDIDATE' && interview.candidateId === session!.userId
  const canAccessAsEmployer =
    session!.role === 'EMPLOYER' &&
    interview.invite.job.organization.ownerId === session!.userId

  if (!canAccessAsCandidate && !canAccessAsEmployer) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json({ interview })
}
