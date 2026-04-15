import { NextRequest, NextResponse } from 'next/server'
import { UserRole } from '@prisma/client'
import { z } from 'zod'
import { hashPassword, createSessionToken, setSessionCookie } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['CANDIDATE', 'EMPLOYER']),
  organizationName: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const data = registerSchema.parse(await request.json())
    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    })
    if (existing) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 409 })
    }

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        passwordHash: await hashPassword(data.password),
        role: data.role as UserRole,
      },
    })

    if (data.role === 'EMPLOYER') {
      await prisma.organization.create({
        data: {
          name: data.organizationName?.trim() || `${data.name}'s Company`,
          ownerId: user.id,
        },
      })
    }

    const token = await createSessionToken({
      userId: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    })
    await setSessionCookie(token)

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to register' }, { status: 500 })
  }
}
