import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/lib/route-auth'
import { prisma } from '@/lib/prisma'
import { buildJobQuestions } from '@/lib/interview'

type Context = {
  params: Promise<{ inviteId: string }>
}

export async function POST(_request: NextRequest, context: Context) {
  const { session, error } = await requireRole('CANDIDATE')
  if (error) return error

  const { inviteId } = await context.params
  const invite = await prisma.interviewInvite.findUnique({
    where: { id: inviteId },
    include: {
      job: true,
    },
  })

  if (!invite || invite.candidateEmail !== session!.email) {
    return NextResponse.json({ error: 'Invite not found' }, { status: 404 })
  }

  if (invite.expiresAt < new Date()) {
    return NextResponse.json({ error: 'Invite expired' }, { status: 410 })
  }

  const existingInterview = await prisma.interview.findFirst({
    where: {
      inviteId,
      candidateId: session!.userId,
      status: 'IN_PROGRESS',
    },
    include: { questions: true },
  })

  if (existingInterview) {
    return NextResponse.json({ interview: existingInterview })
  }

  const questions = buildJobQuestions(invite.job.description, invite.job.questionCount)

  const interview = await prisma.interview.create({
    data: {
      inviteId: invite.id,
      candidateId: session!.userId,
      questions: {
        create: questions,
      },
    },
    include: {
      questions: true,
    },
  })

  await prisma.interviewInvite.update({
    where: { id: invite.id },
    data: { status: 'STARTED' },
  })

  return NextResponse.json({ interview }, { status: 201 })
}
