/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  const employerEmail = 'employer@demo.com'
  const candidateEmail = 'candidate@demo.com'
  const passwordHash = await bcrypt.hash('password123', 10)

  const employer = await prisma.user.upsert({
    where: { email: employerEmail },
    update: {},
    create: {
      email: employerEmail,
      name: 'Demo Employer',
      role: 'EMPLOYER',
      passwordHash,
    },
  })

  await prisma.user.upsert({
    where: { email: candidateEmail },
    update: {},
    create: {
      email: candidateEmail,
      name: 'Demo Candidate',
      role: 'CANDIDATE',
      passwordHash,
    },
  })

  const org = await prisma.organization.upsert({
    where: { id: 'demo-org' },
    update: { ownerId: employer.id },
    create: {
      id: 'demo-org',
      ownerId: employer.id,
      name: 'Demo Hiring Inc',
    },
  })

  await prisma.job.create({
    data: {
      organizationId: org.id,
      title: 'Frontend Engineer',
      description:
        'Build production React and Next.js features. Strong TypeScript and UI system knowledge.',
      requiredSkills: ['React', 'Next.js', 'TypeScript'],
      minExperience: 1,
      maxExperience: 5,
      questionCount: 3,
      interviewMinutes: 20,
    },
  })
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
