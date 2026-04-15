import Link from 'next/link'

export default function Home() {
  return (
    <div className='min-h-screen bg-slate-950 text-slate-100'>
      <div className='mx-auto max-w-6xl px-6 py-16'>
        <header className='flex items-center justify-between'>
          <h1 className='text-2xl font-bold'>Marquees Hiring</h1>
          <div className='flex items-center gap-3'>
            <Link
              href='/login'
              className='rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800'
            >
              Login
            </Link>
            <Link
              href='/register'
              className='rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-500'
            >
              Get Started
            </Link>
          </div>
        </header>

        <main className='mt-20 grid gap-10 md:grid-cols-2 md:items-center'>
          <div>
            <p className='mb-4 inline-flex rounded-full border border-blue-400/40 px-3 py-1 text-xs text-blue-300'>
              AI Interview Platform
            </p>
            <h2 className='text-5xl font-bold leading-tight'>
              Hire smarter with structured AI interviews
            </h2>
            <p className='mt-6 text-lg text-slate-300'>
              Employers create JD-based interviews. Candidates answer through
              guided video flow. Platform returns scorecards with skill
              breakdown and recommendation.
            </p>
            <div className='mt-8 flex gap-3'>
              <Link
                href='/register'
                className='rounded-xl bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500'
              >
                Start as Employer
              </Link>
              <Link
                href='/login'
                className='rounded-xl border border-slate-700 px-6 py-3 font-semibold hover:bg-slate-800'
              >
                Candidate Login
              </Link>
            </div>
          </div>

          <div className='rounded-2xl border border-slate-800 bg-slate-900 p-6'>
            <h3 className='text-xl font-semibold'>Product flow</h3>
            <ul className='mt-4 space-y-3 text-slate-300'>
              <li>1. Employer creates job + JD + interview settings.</li>
              <li>2. Candidate receives invite and starts interview.</li>
              <li>3. System records answers and stores transcripts.</li>
              <li>4. Employer reviews score breakdown and evidence.</li>
            </ul>
            <div className='mt-6 rounded-lg bg-slate-800 p-4 text-sm text-slate-300'>
              Local dev ready with single command: <code>npm run dev</code>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
