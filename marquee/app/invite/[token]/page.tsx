'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

type InvitePayload = {
  id: string
  token: string
  job: {
    title: string
    description: string
    requiredSkills: string[]
    questionCount: number
    interviewMinutes: number
  }
}

export default function InvitePage() {
  const { token } = useParams<{ token: string }>()
  const router = useRouter()
  const [invite, setInvite] = useState<InvitePayload | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function load() {
      const response = await fetch(`/api/invites/${token}`)
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Invite not found')
        return
      }
      setInvite(data.invite)
    }
    load()
  }, [token])

  async function startInterview() {
    if (!invite) return
    setLoading(true)
    const response = await fetch(`/api/candidate/interviews/${invite.id}/start`, {
      method: 'POST',
    })
    const data = await response.json()
    setLoading(false)
    if (!response.ok) {
      setError(data.error || 'Failed to start interview')
      return
    }
    router.push(`/candidate/interviews/${data.interview.id}`)
  }

  if (error) {
    return (
      <div className='min-h-screen bg-slate-950 p-6 text-red-200'>
        <p>{error}</p>
      </div>
    )
  }

  if (!invite) {
    return (
      <div className='min-h-screen bg-slate-950 p-6 text-slate-200'>Loading...</div>
    )
  }

  return (
    <div className='min-h-screen bg-slate-950 text-slate-100 p-6'>
      <div className='mx-auto mt-16 max-w-3xl rounded-xl border border-slate-800 bg-slate-900 p-6'>
        <h1 className='text-3xl font-bold'>{invite.job.title}</h1>
        <p className='mt-3 whitespace-pre-wrap text-slate-300'>
          {invite.job.description}
        </p>
        <div className='mt-4 text-sm text-slate-400'>
          <p>Questions: {invite.job.questionCount}</p>
          <p>Duration: {invite.job.interviewMinutes} minutes</p>
          <p>Skills: {invite.job.requiredSkills.join(', ') || 'N/A'}</p>
        </div>
        <button
          onClick={startInterview}
          disabled={loading}
          className='mt-8 rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-500 disabled:opacity-70'
        >
          {loading ? 'Starting...' : 'Start Interview'}
        </button>
      </div>
    </div>
  )
}
