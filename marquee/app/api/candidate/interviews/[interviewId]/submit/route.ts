import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/lib/route-auth'
import { prisma } from '@/lib/prisma'
import { scoreFromAnswers } from '@/lib/interview'

type Context = {
  params: Promise<{ interviewId: string }>
}

export async function POST(_request: NextRequest, context: Context) {
  const { session, error } = await requireRole('CANDIDATE')
  if (error) return error

  const { interviewId } = await context.params
  const interview = await prisma.interview.findFirst({
    where: {
      id: interviewId,
      candidateId: session!.userId,
    },
    include: {
      invite: {
        include: {
          job: true,
        },
      },
      answers: {
        orderBy: { questionNumber: 'asc' },
      },
    },
  })

  if (!interview) {
    return NextResponse.json({ error: 'Interview not found' }, { status: 404 })
  }

  if (interview.status === 'COMPLETED') {
    const existing = await prisma.interviewEvaluation.findUnique({
      where: { interviewId },
    })
    return NextResponse.json({ evaluation: existing })
  }

  const scoring = scoreFromAnswers(interview.invite.job.title, interview.answers)
  const transcriptEvidence = interview.answers.map((answer) => ({
    questionNumber: answer.questionNumber,
    excerpt: answer.answerText.slice(0, 240),
  }))

  const evaluation = await prisma.interviewEvaluation.create({
    data: {
      interviewId,
      overallScore: scoring.overallScore,
      communicationScore: scoring.communicationScore,
      technicalScore: scoring.technicalScore,
      problemSolvingScore: scoring.problemSolvingScore,
      roleMatchScore: scoring.roleMatchScore,
      confidenceScore: scoring.confidenceScore,
      recommendation: scoring.recommendation,
      strengths: scoring.strengths,
      concerns: scoring.concerns,
      transcriptEvidence,
    },
  })

  await prisma.interview.update({
    where: { id: interviewId },
    data: {
      status: 'COMPLETED',
      submittedAt: new Date(),
    },
  })

  await prisma.interviewInvite.update({
    where: { id: interview.inviteId },
    data: { status: 'SUBMITTED' },
  })

  return NextResponse.json({ evaluation })
}
