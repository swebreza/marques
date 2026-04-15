'use client';

import { EvaluationResponse } from '@/types/evaluation';
import { Question } from '@/types/interview';
import { ResumeUploadResponse } from '@/types/evaluation';

interface EvaluationResultsProps {
  evaluation: EvaluationResponse;
  questions: Question[];
  resumeData: ResumeUploadResponse;
}

export default function EvaluationResults({
  evaluation,
  questions,
  resumeData,
}: EvaluationResultsProps) {
  const getScoreColor = (score: number): string => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getRecommendationColor = (recommendation: string): string => {
    if (recommendation === 'Hire') return 'bg-green-100 text-green-800 border-green-300';
    if (recommendation === 'Maybe') return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    return 'bg-red-100 text-red-800 border-red-300';
  };

  // Calculate circumference for circular progress
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (evaluation.fit_score / 100) * circumference;

  return (
    <div className="w-full max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Evaluation Results</h2>
        <p className="text-gray-600">Your interview performance analysis</p>
      </div>

      {/* Fit Score - Circular Progress */}
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="flex items-center justify-center gap-12">
          <div className="relative w-48 h-48">
            <svg className="transform -rotate-90 w-48 h-48">
              <circle
                cx="96"
                cy="96"
                r={radius}
                stroke="currentColor"
                strokeWidth="12"
                fill="transparent"
                className="text-gray-200"
              />
              <circle
                cx="96"
                cy="96"
                r={radius}
                stroke="currentColor"
                strokeWidth="12"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className={`transition-all duration-1000 ${getScoreColor(evaluation.fit_score)}`}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className={`text-4xl font-bold ${getScoreColor(evaluation.fit_score)}`}>
                  {evaluation.fit_score}
                </div>
                <div className="text-sm text-gray-600">Fit Score</div>
              </div>
            </div>
          </div>
          <div className="flex-1">
            <div className={`inline-block px-6 py-3 rounded-lg border-2 font-semibold text-lg ${getRecommendationColor(evaluation.recommendation)}`}>
              {evaluation.recommendation}
            </div>
            <p className="mt-4 text-gray-700">{evaluation.detailed_analysis}</p>
          </div>
        </div>
      </div>

      {/* Score Breakdown */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Score Breakdown</h3>
        <div className="space-y-4">
          {Object.entries(evaluation.score_breakdown).map(([key, score]) => (
            <div key={key}>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-gray-700 capitalize">
                  {key.replace('_', ' ')}
                </span>
                <span className={`text-sm font-semibold ${getScoreColor(score)}`}>
                  {score}/100
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className={`h-2.5 rounded-full transition-all duration-500 ${
                    score >= 80 ? 'bg-green-600' : score >= 60 ? 'bg-yellow-600' : 'bg-red-600'
                  }`}
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strengths and Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-green-700 mb-4">Strengths</h3>
          <ul className="space-y-2">
            {evaluation.strengths.map((strength, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-green-600 mt-1">✓</span>
                <span className="text-gray-700">{strength}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-red-700 mb-4">Areas for Improvement</h3>
          <ul className="space-y-2">
            {evaluation.weaknesses.map((weakness, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-red-600 mt-1">•</span>
                <span className="text-gray-700">{weakness}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Skills Assessment */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Technical Skills</h3>
          <p className="text-gray-700 leading-relaxed">{evaluation.technical_skills}</p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Communication Skills</h3>
          <p className="text-gray-700 leading-relaxed">{evaluation.communication_skills}</p>
        </div>
      </div>

      {/* Resume Display */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Your Resume</h3>
        <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 max-h-96 overflow-y-auto">
          <p className="text-sm text-gray-600 mb-2 font-semibold">File: {resumeData.file_name}</p>
          <pre className="text-xs text-gray-700 whitespace-pre-wrap font-sans">
            {resumeData.resume_text.substring(0, 2000)}
            {resumeData.resume_text.length > 2000 ? '...' : ''}
          </pre>
        </div>
      </div>
    </div>
  );
}

