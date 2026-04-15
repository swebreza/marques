'use client'

import { useState } from 'react'
import RoleSelector from '../components/RoleSelector'
import ExperienceLevelSelector, {
  ExperienceLevel,
} from '../components/ExperienceLevelSelector'
import ResumeUpload from '../components/ResumeUpload'
import QuestionCard from '../components/QuestionCard'
import InterviewVideoRecorder from '../components/InterviewVideoRecorder'
import EvaluationResults from '../components/EvaluationResults'
import { Question } from '@/types/interview'
import { TranscriptionResponse } from '@/types/transcription'
import { EvaluationResponse, ResumeUploadResponse } from '@/types/evaluation'
import { generateQuestions, evaluateCandidate } from '@/lib/api'
import { InterviewState } from '@/types/interview'

export default function InterviewPage() {
  const [state, setState] = useState<InterviewState>('idle')
  const [role, setRole] = useState<string>('')
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel | null>(null)
  const [resumeData, setResumeData] = useState<ResumeUploadResponse | null>(
    null
  )
  const [questions, setQuestions] = useState<Question[]>([])
  const [transcriptions, setTranscriptions] = useState<TranscriptionResponse[]>(
    []
  )
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)

  const handleRoleSelected = (selectedRole: string) => {
    setRole(selectedRole)
    setState('experience_selected')
  }

  const handleExperienceSelected = (level: ExperienceLevel) => {
    setExperienceLevel(level)
    setState('resume_uploaded')
  }

  const handleResumeUploaded = async (resume: ResumeUploadResponse) => {
    setResumeData(resume)
    setState('questions_loading')
    setError(null)

    try {
      if (!experienceLevel) {
        throw new Error('Experience level not selected')
      }
      const generatedQuestions = await generateQuestions(
        role,
        experienceLevel,
        resume.resume_text
      )
      setQuestions(generatedQuestions)
      setState('q1_display')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate questions'
      )
      setState('error')
    }
  }

  const handleAnswerComplete = async (transcription: TranscriptionResponse) => {
    const newTranscriptions = [...transcriptions, transcription]
    setTranscriptions(newTranscriptions)

    const nextIndex = currentQuestionIndex + 1

    if (nextIndex < questions.length) {
      setCurrentQuestionIndex(nextIndex)
      setState(`q${nextIndex + 1}_display` as InterviewState)
    } else {
      // All questions answered, evaluate
      setState('evaluating')
      try {
        const evaluationResult = await evaluateCandidate(
          role,
          resumeData!.resume_text,
          questions,
          newTranscriptions
        )
        setEvaluation(evaluationResult)
        setState('evaluation_complete')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to evaluate')
        setState('error')
      }
    }
  }

  const getCurrentQuestionState = (): InterviewState => {
    const questionNum = currentQuestionIndex + 1
    if (state.startsWith(`q${questionNum}_`)) {
      return state
    }
    return `q${questionNum}_display` as InterviewState
  }

  const renderContent = () => {
    switch (state) {
      case 'idle':
        return <RoleSelector onRoleSelected={handleRoleSelected} />

      case 'experience_selected':
        return (
          <ExperienceLevelSelector onLevelSelected={handleExperienceSelected} />
        )

      case 'resume_uploaded':
        return <ResumeUpload onResumeUploaded={handleResumeUploaded} />

      case 'questions_loading':
        return (
          <div className='w-full max-w-2xl mx-auto'>
            <div className='bg-white rounded-2xl shadow-xl p-12 text-center'>
              <div className='inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full mb-6'>
                <svg
                  className='animate-spin h-10 w-10 text-white'
                  fill='none'
                  viewBox='0 0 24 24'
                >
                  <circle
                    className='opacity-25'
                    cx='12'
                    cy='12'
                    r='10'
                    stroke='currentColor'
                    strokeWidth='4'
                  ></circle>
                  <path
                    className='opacity-75'
                    fill='currentColor'
                    d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
                  ></path>
                </svg>
              </div>
              <h3 className='text-2xl font-bold text-gray-900 mb-2'>
                Generating Questions
              </h3>
              <p className='text-gray-600'>
                Creating personalized interview questions based on your role and
                experience...
              </p>
            </div>
          </div>
        )

      case 'q1_display':
      case 'q2_display':
      case 'q3_display':
      case 'q1_recording':
      case 'q2_recording':
      case 'q3_recording':
      case 'q1_saving':
      case 'q2_saving':
      case 'q3_saving':
      case 'q1_uploading':
      case 'q2_uploading':
      case 'q3_uploading':
      case 'q1_transcribing':
      case 'q2_transcribing':
      case 'q3_transcribing':
      case 'q1_complete':
      case 'q2_complete':
      case 'q3_complete':
        if (questions.length > 0 && currentQuestionIndex < questions.length) {
          return (
            <div className='space-y-6'>
              <QuestionCard
                question={questions[currentQuestionIndex]}
                currentQuestionNumber={currentQuestionIndex + 1}
                totalQuestions={questions.length}
              />
              <InterviewVideoRecorder
                key={`question-${currentQuestionIndex}`}
                questionText={questions[currentQuestionIndex].text}
                questionNumber={currentQuestionIndex + 1}
                onAnswerComplete={handleAnswerComplete}
                onError={(err) => {
                  setError(err)
                  setState('error')
                }}
              />
            </div>
          )
        }
        return null

      case 'evaluating':
        return (
          <div className='w-full max-w-2xl mx-auto'>
            <div className='bg-white rounded-2xl shadow-xl p-12 text-center'>
              <div className='inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full mb-6'>
                <svg
                  className='animate-spin h-10 w-10 text-white'
                  fill='none'
                  viewBox='0 0 24 24'
                >
                  <circle
                    className='opacity-25'
                    cx='12'
                    cy='12'
                    r='10'
                    stroke='currentColor'
                    strokeWidth='4'
                  ></circle>
                  <path
                    className='opacity-75'
                    fill='currentColor'
                    d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
                  ></path>
                </svg>
              </div>
              <h3 className='text-2xl font-bold text-gray-900 mb-2'>
                Evaluating Performance
              </h3>
              <p className='text-gray-600 mb-1'>
                Analyzing your interview responses...
              </p>
              <p className='text-sm text-gray-500'>This may take a moment</p>
            </div>
          </div>
        )

      case 'evaluation_complete':
        if (evaluation && resumeData) {
          return (
            <EvaluationResults
              evaluation={evaluation}
              questions={questions}
              resumeData={resumeData}
            />
          )
        }
        return null

      case 'error':
        return (
          <div className='w-full max-w-2xl mx-auto'>
            <div className='bg-white rounded-2xl shadow-xl p-10 border-2 border-red-200'>
              <div className='text-center'>
                <div className='inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4'>
                  <svg
                    className='w-8 h-8 text-red-600'
                    fill='none'
                    stroke='currentColor'
                    viewBox='0 0 24 24'
                  >
                    <path
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth={2}
                      d='M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
                    />
                  </svg>
                </div>
                <h3 className='text-2xl font-bold text-red-800 mb-3'>Error</h3>
                <p className='text-red-600 mb-6 text-lg'>{error}</p>
                <button
                  onClick={() => {
                    setState('idle')
                    setError(null)
                    setRole('')
                    setExperienceLevel(null)
                    setResumeData(null)
                    setQuestions([])
                    setTranscriptions([])
                    setEvaluation(null)
                    setCurrentQuestionIndex(0)
                  }}
                  className='px-8 py-4 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-xl hover:from-red-700 hover:to-pink-700 transition-all duration-300 font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105'
                >
                  Start Over
                </button>
              </div>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className='min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 py-8 px-4'>
      <div className='max-w-7xl mx-auto'>
        <header className='text-center mb-10'>
          <div className='inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-full mb-4 shadow-lg'>
            <span className='text-4xl'>🎯</span>
          </div>
          <h1 className='text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-3'>
            AI-Powered Interview
          </h1>
          <p className='text-gray-600 text-lg'>
            Record your answers and get instant AI evaluation
          </p>
        </header>

        <main className='mb-12'>{renderContent()}</main>

        {/*
        <footer className="mt-16 text-center">
          <div className="inline-flex items-center gap-2 px-6 py-3 bg-white/80 backdrop-blur-sm rounded-full shadow-lg">
            <span className="text-sm text-gray-600 font-medium">
              Powered by <span className="font-bold text-blue-600">Gemini AI</span> • <span className="font-bold text-purple-600">Whisper</span> • <span className="font-bold text-pink-600">Next.js</span>
            </span>
          </div>
        </footer>
        */}
      </div>
    </div>
  )
}
