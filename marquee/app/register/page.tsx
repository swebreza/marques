'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FormEvent, useState } from 'react'

type Role = 'CANDIDATE' | 'EMPLOYER'

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('CANDIDATE')
  const [organizationName, setOrganizationName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        password,
        role,
        organizationName: role === 'EMPLOYER' ? organizationName : undefined,
      }),
    })

    const data = await response.json()
    setLoading(false)

    if (!response.ok) {
      setError(data.error || 'Registration failed')
      return
    }

    router.push(data.user.role === 'EMPLOYER' ? '/employer' : '/candidate')
  }

  return (
    <div className='min-h-screen bg-slate-950 text-slate-100 p-6'>
      <div className='mx-auto mt-16 max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8'>
        <h1 className='text-3xl font-bold'>Create account</h1>
        <p className='mt-2 text-sm text-slate-400'>
          Start as employer or candidate.
        </p>
        <form onSubmit={handleSubmit} className='mt-8 space-y-4'>
          <div>
            <label className='mb-2 block text-sm'>Name</label>
            <input
              className='w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2'
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
          <div>
            <label className='mb-2 block text-sm'>Email</label>
            <input
              type='email'
              className='w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2'
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div>
            <label className='mb-2 block text-sm'>Password</label>
            <input
              type='password'
              className='w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2'
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={6}
              required
            />
          </div>
          <div>
            <label className='mb-2 block text-sm'>Role</label>
            <select
              className='w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2'
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              <option value='CANDIDATE'>Candidate</option>
              <option value='EMPLOYER'>Employer</option>
            </select>
          </div>
          {role === 'EMPLOYER' && (
            <div>
              <label className='mb-2 block text-sm'>Organization Name</label>
              <input
                className='w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2'
                value={organizationName}
                onChange={(event) => setOrganizationName(event.target.value)}
                placeholder='Acme Inc'
              />
            </div>
          )}
          {error && (
            <p className='rounded-md border border-red-700 bg-red-950/50 px-3 py-2 text-sm text-red-200'>
              {error}
            </p>
          )}
          <button
            disabled={loading}
            className='w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-500 disabled:opacity-60'
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <p className='mt-6 text-sm text-slate-400'>
          Already have account?{' '}
          <Link href='/login' className='text-blue-300 hover:text-blue-200'>
            Login
          </Link>
        </p>
      </div>
    </div>
  )
}
