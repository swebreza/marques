import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { randomUUID } from 'crypto'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/route-auth'

const inviteSchema = z.object({
  jobId: z.string().min(1),
  candidateEmail: z.string().email(),
  expiresInDays: z.number().int().min(1).max(60).default(14),
})

export async function POST(request: NextRequest) {
  const { session, error } = await requireRole('EMPLOYER')
  if (error) return error

  try {
    const payload = inviteSchema.parse(await request.json())

    const job = await prisma.job.findFirst({
      where: {
        id: payload.jobId,
        organization: { ownerId: session!.userId },
      },
      select: { id: true },
    })

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 })
    }

    const token = randomUUID()
    const invite = await prisma.interviewInvite.create({
      data: {
        token,
        jobId: job.id,
        candidateEmail: payload.candidateEmail.toLowerCase(),
        createdById: session!.userId,
        expiresAt: new Date(Date.now() + payload.expiresInDays * 24 * 60 * 60 * 1000),
      },
    })

    return NextResponse.json({
      invite: {
        ...invite,
        interviewUrl: `/invite/${invite.token}`,
      },
    })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to create invite' }, { status: 500 })
  }
}
