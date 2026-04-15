'use client';

import { Question } from '@/types/interview';

interface QuestionCardProps {
  question: Question;
  currentQuestionNumber: number;
  totalQuestions: number;
}

export default function QuestionCard({
  question,
  currentQuestionNumber,
  totalQuestions,
}: QuestionCardProps) {
  const progress = ((currentQuestionNumber - 1) / totalQuestions) * 100;

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-bold text-blue-600 uppercase tracking-wide">
              Question {currentQuestionNumber} of {totalQuestions}
            </span>
            <span className="text-sm font-semibold text-gray-600">
              {Math.round(progress)}% Complete
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-600 to-purple-600 h-3 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="p-8 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 rounded-xl border-2 border-blue-200">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                <span className="text-2xl font-bold text-white">{currentQuestionNumber}</span>
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 leading-relaxed">
                {question.text}
              </h3>
              <div className="flex items-center gap-2 text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-medium">
                  Take your time to think, then record your answer (2-3 minutes recommended)
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

