'use client';

import { useState } from 'react';

export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead' | 'executive';

interface ExperienceLevelSelectorProps {
  onLevelSelected: (level: ExperienceLevel) => void;
}

const EXPERIENCE_LEVELS: Array<{
  value: ExperienceLevel;
  label: string;
  description: string;
  icon: string;
}> = [
  {
    value: 'entry',
    label: 'Entry Level',
    description: '0-2 years of experience',
    icon: '🌱',
  },
  {
    value: 'mid',
    label: 'Mid Level',
    description: '2-5 years of experience',
    icon: '🚀',
  },
  {
    value: 'senior',
    label: 'Senior',
    description: '5-8 years of experience',
    icon: '⭐',
  },
  {
    value: 'lead',
    label: 'Lead / Principal',
    description: '8+ years of experience',
    icon: '👑',
  },
  {
    value: 'executive',
    label: 'Executive',
    description: 'Leadership and strategic roles',
    icon: '🎯',
  },
];

export default function ExperienceLevelSelector({ onLevelSelected }: ExperienceLevelSelectorProps) {
  const [selectedLevel, setSelectedLevel] = useState<ExperienceLevel | null>(null);

  const handleSelect = (level: ExperienceLevel) => {
    setSelectedLevel(level);
  };

  const handleContinue = () => {
    if (selectedLevel) {
      onLevelSelected(selectedLevel);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full mb-4">
            <span className="text-3xl">📊</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Select Your Experience Level
          </h2>
          <p className="text-gray-600 text-lg">
            This helps us tailor the interview questions to your level
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {EXPERIENCE_LEVELS.map((level) => (
            <button
              key={level.value}
              onClick={() => handleSelect(level.value)}
              className={`
                relative p-6 rounded-xl border-2 transition-all duration-300 transform hover:scale-105
                ${
                  selectedLevel === level.value
                    ? 'border-blue-500 bg-blue-50 shadow-lg scale-105'
                    : 'border-gray-200 bg-white hover:border-blue-300 hover:shadow-md'
                }
              `}
            >
              <div className="text-center">
                <div className="text-4xl mb-3">{level.icon}</div>
                <h3 className="font-bold text-gray-900 mb-2">{level.label}</h3>
                <p className="text-sm text-gray-600">{level.description}</p>
              </div>
              {selectedLevel === level.value && (
                <div className="absolute top-2 right-2">
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>

        <div className="flex justify-center">
          <button
            onClick={handleContinue}
            disabled={!selectedLevel}
            className={`
              px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 transform
              ${
                selectedLevel
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl hover:scale-105'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }
            `}
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}

