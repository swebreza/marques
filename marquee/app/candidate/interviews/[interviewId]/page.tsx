'use client'

import { useParams, useRouter } from 'next/navigation'
import { FormEvent, useEffect, useMemo, useState } from 'react'

type InterviewData = {
  id: string
  status: 'IN_PROGRESS' | 'COMPLETED'
  invite: {
    job: {
      title: string
    }
  }
  questions: Array<{
    questionNumber: number
    text: string
  }>
  answers: Array<{
    questionNumber: number
    answerText: string
  }>
  evaluation: {
    overallScore: number
    recommendation: string
  } | null
}

export default function CandidateInterviewPage() {
  const { interviewId } = useParams<{ interviewId: string }>()
  const router = useRouter()
  const [interview, setInterview] = useState<InterviewData | null>(null)
  const [activeQuestion, setActiveQuestion] = useState(1)
  const [draftAnswers, setDraftAnswers] = useState<Record<number, string>>({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    async function load() {
      const response = await fetch(`/api/interviews/${interviewId}`)
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Failed to load interview')
        return
      }
      setInterview(data.interview)
      const initialDrafts: Record<number, string> = {}
      data.interview.answers.forEach(
        (answer: { questionNumber: number; answerText: string }) => {
          initialDrafts[answer.questionNumber] = answer.answerText
        }
      )
      setDraftAnswers(initialDrafts)
    }
    void load()
  }, [interviewId])

  const currentQuestion = useMemo(() => {
    return interview?.questions.find((q) => q.questionNumber === activeQuestion)
  }, [interview, activeQuestion])

  async function saveAnswer(event: FormEvent) {
    event.preventDefault()
    const answerText = draftAnswers[activeQuestion] ?? ''
    if (!answerText.trim()) return
    setSaving(true)
    const response = await fetch(`/api/candidate/interviews/${interviewId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionNumber: activeQuestion,
        answerText: answerText.trim(),
        transcriptJson: { text: answerText.trim() },
      }),
    })
    const data = await response.json()
    setSaving(false)
    if (!response.ok) {
      setError(data.error || 'Failed to save answer')
      return
    }
    const refreshResponse = await fetch(`/api/interviews/${interviewId}`)
    const refreshData = await refreshResponse.json()
    if (refreshResponse.ok) {
      setInterview(refreshData.interview)
    }
    const next = activeQuestion + 1
    if (interview && next <= interview.questions.length) {
      setActiveQuestion(next)
    }
  }

  async function submitInterview() {
    setSubmitting(true)
    const response = await fetch(`/api/candidate/interviews/${interviewId}/submit`, {
      method: 'POST',
    })
    const data = await response.json()
    setSubmitting(false)
    if (!response.ok) {
      setError(data.error || 'Failed to submit interview')
      return
    }
    const refreshResponse = await fetch(`/api/interviews/${interviewId}`)
    const refreshData = await refreshResponse.json()
    if (refreshResponse.ok) {
      setInterview(refreshData.interview)
    }
    if (data.evaluation) {
      router.push('/candidate')
    }
  }

  if (!interview) {
    return (
      <div className='min-h-screen bg-slate-950 p-6 text-slate-200'>Loading...</div>
    )
  }

  if (interview.status === 'COMPLETED') {
    return (
      <div className='min-h-screen bg-slate-950 p-6 text-slate-100'>
        <div className='mx-auto mt-16 max-w-2xl rounded-xl border border-slate-800 bg-slate-900 p-6'>
          <h1 className='text-2xl font-bold'>Interview Completed</h1>
          <p className='mt-2 text-slate-300'>
            Recommendation: {interview.evaluation?.recommendation ?? 'Submitted'}
          </p>
          <p className='mt-1 text-slate-300'>
            Score: {interview.evaluation?.overallScore?.toFixed(1) ?? '-'}
          </p>
          <a href='/candidate' className='mt-6 inline-block text-blue-300 underline'>
            Back to dashboard
          </a>
        </div>
      </div>
    )
  }

  const allAnswered = interview.questions.every((q) =>
    interview.answers.some((a) => a.questionNumber === q.questionNumber)
  )

  return (
    <div className='min-h-screen bg-slate-950 text-slate-100 p-6'>
      <div className='mx-auto max-w-4xl space-y-5'>
        <h1 className='text-2xl font-bold'>{interview.invite.job.title} Interview</h1>
        {error && (
          <p className='rounded-md border border-red-700 bg-red-950/50 px-3 py-2 text-red-200'>
            {error}
          </p>
        )}
        <div className='flex flex-wrap gap-2'>
          {interview.questions.map((question) => {
            const answered = interview.answers.some(
              (item) => item.questionNumber === question.questionNumber
            )
            return (
              <button
                key={question.questionNumber}
                type='button'
                onClick={() => setActiveQuestion(question.questionNumber)}
                className={`rounded-full px-3 py-1 text-sm ${
                  activeQuestion === question.questionNumber
                    ? 'bg-blue-600'
                    : answered
                    ? 'bg-emerald-700'
                    : 'bg-slate-700'
                }`}
              >
                Q{question.questionNumber}
              </button>
            )
          })}
        </div>
        <section className='rounded-xl border border-slate-800 bg-slate-900 p-5'>
          <p className='text-sm text-slate-400'>
            Question {activeQuestion} of {interview.questions.length}
          </p>
          <h2 className='mt-2 text-xl font-semibold'>{currentQuestion?.text}</h2>
          <form onSubmit={saveAnswer} className='mt-4 space-y-3'>
            <textarea
              className='min-h-36 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2'
              placeholder='Type your answer (or paste transcript)'
              value={draftAnswers[activeQuestion] ?? ''}
              onChange={(event) =>
                setDraftAnswers((prev) => ({
                  ...prev,
                  [activeQuestion]: event.target.value,
                }))
              }
            />
            <button
              disabled={saving || !(draftAnswers[activeQuestion] || '').trim()}
              className='rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-500 disabled:opacity-60'
            >
              {saving ? 'Saving...' : 'Save Answer'}
            </button>
          </form>
        </section>
        {allAnswered && (
          <button
            onClick={submitInterview}
            disabled={submitting}
            className='rounded-lg bg-emerald-600 px-5 py-3 font-semibold hover:bg-emerald-500 disabled:opacity-70'
          >
            {submitting ? 'Submitting...' : 'Submit Interview'}
          </button>
        )}
      </div>
    </div>
  )
}
