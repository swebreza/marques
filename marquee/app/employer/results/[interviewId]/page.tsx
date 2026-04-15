'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'

type InterviewDetail = {
  id: string
  candidate: { name: string; email: string }
  invite: { job: { title: string; description: string } }
  evaluation: {
    overallScore: number
    communicationScore: number
    technicalScore: number
    problemSolvingScore: number
    roleMatchScore: number
    confidenceScore: number
    recommendation: string
    strengths: string[]
    concerns: string[]
  } | null
  answers: Array<{
    questionNumber: number
    answerText: string
  }>
}

export default function EmployerResultDetailPage() {
  const { interviewId } = useParams<{ interviewId: string }>()
  const [data, setData] = useState<InterviewDetail | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const response = await fetch(`/api/interviews/${interviewId}`)
      const payload = await response.json()
      if (!response.ok) {
        setError(payload.error || 'Failed to load interview')
        return
      }
      setData(payload.interview)
    }
    load()
  }, [interviewId])

  if (error) {
    return (
      <div className='min-h-screen bg-slate-950 p-6 text-red-200'>
        <p>{error}</p>
      </div>
    )
  }

  if (!data) {
    return (
      <div className='min-h-screen bg-slate-950 p-6 text-slate-200'>
        Loading...
      </div>
    )
  }

  const metrics = data.evaluation
    ? [
        ['Overall Score', data.evaluation.overallScore],
        ['Communication', data.evaluation.communicationScore],
        ['Technical', data.evaluation.technicalScore],
        ['Problem Solving', data.evaluation.problemSolvingScore],
        ['Role Match', data.evaluation.roleMatchScore],
        ['Confidence', data.evaluation.confidenceScore],
      ]
    : []

  return (
    <div className='min-h-screen bg-slate-950 text-slate-100 p-6'>
      <div className='mx-auto max-w-5xl space-y-6'>
        <Link href='/employer' className='text-sm text-blue-300 underline'>
          Back to dashboard
        </Link>

        <section className='rounded-xl border border-slate-800 bg-slate-900 p-5'>
          <h1 className='text-2xl font-bold'>Interview Result</h1>
          <p className='mt-2 text-slate-300'>
            {data.candidate.name} ({data.candidate.email}) - {data.invite.job.title}
          </p>
          <p className='mt-1 text-sm text-slate-400'>
            Recommendation: {data.evaluation?.recommendation ?? 'Pending'}
          </p>
        </section>

        {data.evaluation && (
          <section className='grid gap-4 md:grid-cols-3'>
            {metrics.map(([label, score]) => (
              <div
                key={label}
                className='rounded-lg border border-slate-800 bg-slate-900 p-4'
              >
                <p className='text-sm text-slate-400'>{label}</p>
                <p className='mt-1 text-2xl font-bold'>{Number(score).toFixed(1)}</p>
              </div>
            ))}
          </section>
        )}

        {data.evaluation && (
          <section className='grid gap-4 md:grid-cols-2'>
            <div className='rounded-xl border border-slate-800 bg-slate-900 p-5'>
              <h2 className='font-semibold'>Strengths</h2>
              <ul className='mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300'>
                {data.evaluation.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className='rounded-xl border border-slate-800 bg-slate-900 p-5'>
              <h2 className='font-semibold'>Concerns</h2>
              <ul className='mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300'>
                {data.evaluation.concerns.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section className='rounded-xl border border-slate-800 bg-slate-900 p-5'>
          <h2 className='font-semibold'>Answer Evidence</h2>
          <div className='mt-3 space-y-3'>
            {data.answers.map((answer) => (
              <div key={answer.questionNumber} className='rounded-lg bg-slate-950 p-3'>
                <p className='text-sm text-slate-400'>Q{answer.questionNumber}</p>
                <p className='mt-1 text-sm text-slate-200'>{answer.answerText}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
