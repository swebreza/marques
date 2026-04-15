import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireRole } from '@/lib/route-auth'
import { prisma } from '@/lib/prisma'

type Context = {
  params: Promise<{ interviewId: string }>
}

const answerSchema = z.object({
  questionNumber: z.number().int().min(1),
  answerText: z.string().min(1),
  transcriptJson: z.any().optional(),
})

export async function POST(request: NextRequest, context: Context) {
  const { session, error } = await requireRole('CANDIDATE')
  if (error) return error

  try {
    const { interviewId } = await context.params
    const payload = answerSchema.parse(await request.json())

    const interview = await prisma.interview.findFirst({
      where: {
        id: interviewId,
        candidateId: session!.userId,
        status: 'IN_PROGRESS',
      },
      select: { id: true },
    })

    if (!interview) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 })
    }

    const answer = await prisma.interviewAnswer.upsert({
      where: {
        interviewId_questionNumber: {
          interviewId,
          questionNumber: payload.questionNumber,
        },
      },
      update: {
        answerText: payload.answerText,
        transcriptJson: payload.transcriptJson,
      },
      create: {
        interviewId,
        questionNumber: payload.questionNumber,
        answerText: payload.answerText,
        transcriptJson: payload.transcriptJson,
      },
    })

    return NextResponse.json({ answer })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to save answer' }, { status: 500 })
  }
}
