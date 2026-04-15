'use client'

import Link from 'next/link'
import { FormEvent, useEffect, useState } from 'react'

type Job = {
  id: string
  title: string
  description: string
  requiredSkills: string[]
  minExperience: number
  maxExperience: number
  questionCount: number
  interviewMinutes: number
}

type InterviewRecord = {
  id: string
  candidate: { name: string; email: string }
  invite: { job: { title: string } }
  evaluation: { overallScore: number; recommendation: string } | null
}

export default function EmployerDashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [results, setResults] = useState<InterviewRecord[]>([])
  const [error, setError] = useState('')
  const [inviteLink, setInviteLink] = useState('')
  const [form, setForm] = useState({
    title: '',
    description: '',
    skills: '',
    minExperience: 0,
    maxExperience: 5,
    questionCount: 3,
    interviewMinutes: 20,
  })
  const [inviteForm, setInviteForm] = useState({
    jobId: '',
    candidateEmail: '',
    expiresInDays: 14,
  })

  async function loadJobs() {
    const response = await fetch('/api/employer/jobs')
    const data = await response.json()
    if (response.ok) {
      setJobs(data.jobs)
      if (data.jobs.length > 0 && !inviteForm.jobId) {
        setInviteForm((prev) => ({ ...prev, jobId: data.jobs[0].id }))
      }
    }
  }

  async function loadResults() {
    const response = await fetch('/api/employer/results')
    const data = await response.json()
    if (response.ok) setResults(data.interviews)
  }

  useEffect(() => {
    async function load() {
      await loadJobs()
      await loadResults()
    }
    void load()
  }, [])

  async function handleCreateJob(event: FormEvent) {
    event.preventDefault()
    setError('')
    const response = await fetch('/api/employer/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title,
        description: form.description,
        requiredSkills: form.skills
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        minExperience: Number(form.minExperience),
        maxExperience: Number(form.maxExperience),
        questionCount: Number(form.questionCount),
        interviewMinutes: Number(form.interviewMinutes),
      }),
    })

    const data = await response.json()
    if (!response.ok) {
      setError(data.error || 'Failed to create job')
      return
    }
    setForm({
      title: '',
      description: '',
      skills: '',
      minExperience: 0,
      maxExperience: 5,
      questionCount: 3,
      interviewMinutes: 20,
    })
    loadJobs()
  }

  async function handleCreateInvite(event: FormEvent) {
    event.preventDefault()
    setError('')
    setInviteLink('')
    const response = await fetch('/api/employer/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId: inviteForm.jobId,
        candidateEmail: inviteForm.candidateEmail,
        expiresInDays: Number(inviteForm.expiresInDays),
      }),
    })
    const data = await response.json()
    if (!response.ok) {
      setError(data.error || 'Failed to create invite')
      return
    }
    setInviteLink(`${window.location.origin}${data.invite.interviewUrl}`)
    setInviteForm((prev) => ({ ...prev, candidateEmail: '' }))
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    window.location.href = '/login'
  }

  return (
    <div className='min-h-screen bg-slate-950 text-slate-100 p-6'>
      <div className='mx-auto max-w-6xl space-y-8'>
        <header className='flex items-center justify-between'>
          <h1 className='text-3xl font-bold'>Employer Dashboard</h1>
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

        <section className='grid gap-6 md:grid-cols-2'>
          <form
            onSubmit={handleCreateJob}
            className='space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-5'
          >
            <h2 className='text-xl font-semibold'>Create Job / JD</h2>
            <input
              className='w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
              placeholder='Job title'
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <textarea
              className='min-h-32 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
              placeholder='JD details'
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
            <input
              className='w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
              placeholder='Skills comma separated'
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
            />
            <div className='grid grid-cols-2 gap-3'>
              <input
                type='number'
                className='rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
                placeholder='Min exp'
                value={form.minExperience}
                onChange={(e) =>
                  setForm({ ...form, minExperience: Number(e.target.value) })
                }
              />
              <input
                type='number'
                className='rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
                placeholder='Max exp'
                value={form.maxExperience}
                onChange={(e) =>
                  setForm({ ...form, maxExperience: Number(e.target.value) })
                }
              />
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <input
                type='number'
                className='rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
                placeholder='Question count'
                value={form.questionCount}
                onChange={(e) =>
                  setForm({ ...form, questionCount: Number(e.target.value) })
                }
              />
              <input
                type='number'
                className='rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
                placeholder='Interview minutes'
                value={form.interviewMinutes}
                onChange={(e) =>
                  setForm({ ...form, interviewMinutes: Number(e.target.value) })
                }
              />
            </div>
            <button className='rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-500'>
              Save Job
            </button>
          </form>

          <form
            onSubmit={handleCreateInvite}
            className='space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-5'
          >
            <h2 className='text-xl font-semibold'>Invite Candidate</h2>
            <select
              className='w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
              value={inviteForm.jobId}
              onChange={(e) => setInviteForm({ ...inviteForm, jobId: e.target.value })}
              required
            >
              <option value=''>Select job</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
            <input
              type='email'
              className='w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
              placeholder='candidate@email.com'
              value={inviteForm.candidateEmail}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, candidateEmail: e.target.value })
              }
              required
            />
            <input
              type='number'
              className='w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
              value={inviteForm.expiresInDays}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, expiresInDays: Number(e.target.value) })
              }
            />
            <button className='rounded-lg bg-emerald-600 px-4 py-2 font-semibold hover:bg-emerald-500'>
              Generate Invite
            </button>
            {inviteLink && (
              <div className='rounded-md border border-emerald-800 bg-emerald-950/40 p-3 text-sm'>
                <p className='mb-2'>Invite URL:</p>
                <a className='break-all text-emerald-200 underline' href={inviteLink}>
                  {inviteLink}
                </a>
              </div>
            )}
          </form>
        </section>

        <section className='rounded-xl border border-slate-800 bg-slate-900 p-5'>
          <h2 className='text-xl font-semibold'>Interview Results</h2>
          <div className='mt-4 space-y-3'>
            {results.length === 0 && (
              <p className='text-sm text-slate-400'>No completed interviews yet.</p>
            )}
            {results.map((item) => (
              <div
                key={item.id}
                className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 p-4'
              >
                <div>
                  <p className='font-semibold'>
                    {item.candidate.name} - {item.invite.job.title}
                  </p>
                  <p className='text-sm text-slate-400'>{item.candidate.email}</p>
                </div>
                <div className='text-right'>
                  <p className='font-semibold'>
                    Score: {item.evaluation?.overallScore?.toFixed(1) ?? '-'}
                  </p>
                  <p className='text-sm text-slate-300'>
                    {item.evaluation?.recommendation ?? 'Pending'}
                  </p>
                  <Link
                    href={`/employer/results/${item.id}`}
                    className='text-sm text-blue-300 underline'
                  >
                    View details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
