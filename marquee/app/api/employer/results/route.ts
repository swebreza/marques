import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/route-auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const { session, error } = await requireRole('EMPLOYER')
  if (error) return error

  const interviews = await prisma.interview.findMany({
    where: {
      invite: {
        job: {
          organization: {
            ownerId: session!.userId,
          },
        },
      },
    },
    include: {
      candidate: {
        select: { name: true, email: true },
      },
      invite: {
        include: {
          job: {
            select: { title: true },
          },
        },
      },
      evaluation: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ interviews })
}
