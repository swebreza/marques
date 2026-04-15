'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { FormEvent, useState } from 'react'

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const next = searchParams.get('next')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    const data = await response.json()
    setLoading(false)

    if (!response.ok) {
      setError(data.error || 'Login failed')
      return
    }

    if (next) {
      router.push(next)
      return
    }
    router.push(data.user.role === 'EMPLOYER' ? '/employer' : '/candidate')
  }

  return (
    <div className='min-h-screen bg-slate-950 text-slate-100 p-6'>
      <div className='mx-auto mt-20 max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8'>
        <h1 className='text-3xl font-bold'>Login</h1>
        <p className='mt-2 text-sm text-slate-400'>
          Candidate and employer sign in with email/password.
        </p>

        <form onSubmit={handleSubmit} className='mt-8 space-y-4'>
          <div>
            <label className='block text-sm mb-2'>Email</label>
            <input
              className='w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2'
              type='email'
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div>
            <label className='block text-sm mb-2'>Password</label>
            <input
              className='w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2'
              type='password'
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          {error && (
            <p className='rounded-md border border-red-700 bg-red-950/50 px-3 py-2 text-sm text-red-200'>
              {error}
            </p>
          )}
          <button
            disabled={loading}
            className='w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-500 disabled:opacity-60'
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className='mt-6 text-sm text-slate-400'>
          No account?{' '}
          <Link href='/register' className='text-blue-300 hover:text-blue-200'>
            Register
          </Link>
        </p>
      </div>
    </div>
  )
}
