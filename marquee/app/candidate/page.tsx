'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type Invite = {
  id: string
  token: string
  status: 'PENDING' | 'STARTED' | 'SUBMITTED' | 'EXPIRED'
  expiresAt: string
  job: {
    title: string
    description: string
    requiredSkills: string[]
  }
  interviews: Array<{
    id: string
    status: 'IN_PROGRESS' | 'COMPLETED'
    evaluation?: {
      overallScore: number
      recommendation: string
    } | null
  }>
}

export default function CandidateDashboardPage() {
  const [invites, setInvites] = useState<Invite[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const response = await fetch('/api/candidate/invites')
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Failed to load invites')
        return
      }
      setInvites(data.invites)
    }
    load()
  }, [])

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login'
  }

  return (
    <div className='min-h-screen bg-slate-950 text-slate-100 p-6'>
      <div className='mx-auto max-w-5xl space-y-6'>
        <header className='flex items-center justify-between'>
          <h1 className='text-3xl font-bold'>Candidate Dashboard</h1>
          <button
            onClick={logout}
            className='rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800'
          >
            Logout
          </button>
        </header>

        {error && (
          <p className='rounded-md border border-red-700 bg-red-950/50 px-4 py-2 text-red-200'>
            {error}
          </p>
        )}

        <section className='rounded-xl border border-slate-800 bg-slate-900 p-5'>
          <h2 className='text-xl font-semibold'>My Interview Invites</h2>
          <div className='mt-4 space-y-4'>
            {invites.length === 0 && (
              <p className='text-sm text-slate-400'>
                No invites yet. Ask employer to invite this email address.
              </p>
            )}
            {invites.map((invite) => {
              const existing = invite.interviews[0]
              return (
                <div
                  key={invite.id}
                  className='rounded-lg border border-slate-800 bg-slate-950 p-4'
                >
                  <div className='flex flex-wrap items-start justify-between gap-3'>
                    <div>
                      <p className='font-semibold'>{invite.job.title}</p>
                      <p className='mt-1 text-sm text-slate-400 line-clamp-2'>
                        {invite.job.description}
                      </p>
                      <p className='mt-2 text-xs text-slate-500'>
                        Expires: {new Date(invite.expiresAt).toLocaleString()}
                      </p>
                    </div>
                    <div className='text-right'>
                      {existing?.status === 'COMPLETED' ? (
                        <div className='text-sm text-emerald-300'>
                          Completed - {existing.evaluation?.recommendation ?? 'Done'}
                        </div>
                      ) : existing?.id ? (
                        <Link
                          href={`/candidate/interviews/${existing.id}`}
                          className='rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold hover:bg-blue-500'
                        >
                          Continue Interview
                        </Link>
                      ) : (
                        <Link
                          href={`/invite/${invite.token}`}
                          className='rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold hover:bg-blue-500'
                        >
                          Start Interview
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
