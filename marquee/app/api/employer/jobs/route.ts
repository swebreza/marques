import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/route-auth'

const createJobSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(20),
  requiredSkills: z.array(z.string()).default([]),
  minExperience: z.number().int().min(0).max(30),
  maxExperience: z.number().int().min(0).max(40),
  questionCount: z.number().int().min(1).max(10).default(3),
  interviewMinutes: z.number().int().min(5).max(120).default(20),
})

export async function GET() {
  const { session, error } = await requireRole('EMPLOYER')
  if (error) return error

  const organization = await prisma.organization.findFirst({
    where: { ownerId: session!.userId },
    include: {
      jobs: {
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  return NextResponse.json({ jobs: organization?.jobs ?? [] })
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireRole('EMPLOYER')
  if (error) return error

  try {
    const payload = createJobSchema.parse(await request.json())
    const organization = await prisma.organization.findFirst({
      where: { ownerId: session!.userId },
      select: { id: true },
    })
    if (!organization) {
      return NextResponse.json(
        { error: 'Employer organization not found' },
        { status: 404 }
      )
    }

    const job = await prisma.job.create({
      data: {
        organizationId: organization.id,
        title: payload.title,
        description: payload.description,
        requiredSkills: payload.requiredSkills,
        minExperience: payload.minExperience,
        maxExperience: payload.maxExperience,
        questionCount: payload.questionCount,
        interviewMinutes: payload.interviewMinutes,
      },
    })

    return NextResponse.json({ job }, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 })
  }
}
