import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/route-auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const { session, error } = await requireRole('CANDIDATE')
  if (error) return error

  const invites = await prisma.interviewInvite.findMany({
    where: {
      candidateEmail: session!.email,
      expiresAt: { gt: new Date() },
    },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          description: true,
          requiredSkills: true,
          minExperience: true,
          maxExperience: true,
          questionCount: true,
          interviewMinutes: true,
        },
      },
      interviews: {
        where: {
          candidateId: session!.userId,
        },
        select: {
          id: true,
          status: true,
          submittedAt: true,
          evaluation: {
            select: {
              overallScore: true,
              recommendation: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ invites })
}
