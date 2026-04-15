'use client';

import { WordTimestamp } from '@/types/transcription';
import { useState } from 'react';

interface WordTimelineProps {
  wordTimestamps: WordTimestamp[];
}

export default function WordTimeline({ wordTimestamps }: WordTimelineProps) {
  const [selectedWord, setSelectedWord] = useState<number | null>(null);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(2);
    return `${mins}:${secs.padStart(5, '0')}`;
  };

  const handleWordClick = (index: number) => {
    setSelectedWord(index === selectedWord ? null : index);
  };

  if (wordTimestamps.length === 0) {
    return (
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 text-center text-gray-500">
        No word timestamps available
      </div>
    );
  }

  return (
    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 max-h-96 overflow-y-auto">
      <div className="flex flex-wrap gap-2">
        {wordTimestamps.map((word, index) => (
          <button
            key={index}
            onClick={() => handleWordClick(index)}
            className={`
              px-3 py-1.5 rounded-md text-sm transition-colors
              ${
                selectedWord === index
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-blue-100 border border-gray-300'
              }
            `}
            title={`${word.word} (${formatTime(word.start)} - ${formatTime(word.end)})`}
          >
            <span className="font-medium">{word.word}</span>
            <span className="ml-2 text-xs opacity-75">
              {formatTime(word.start)}
            </span>
          </button>
        ))}
      </div>
      
      {selectedWord !== null && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-gray-700">
            <span className="font-semibold">Word:</span> {wordTimestamps[selectedWord].word}
          </p>
          <p className="text-sm text-gray-600">
            <span className="font-semibold">Start:</span> {formatTime(wordTimestamps[selectedWord].start)}
            {' | '}
            <span className="font-semibold">End:</span> {formatTime(wordTimestamps[selectedWord].end)}
            {' | '}
            <span className="font-semibold">Duration:</span>{' '}
            {(wordTimestamps[selectedWord].end - wordTimestamps[selectedWord].start).toFixed(2)}s
          </p>
        </div>
      )}
    </div>
  );
}

