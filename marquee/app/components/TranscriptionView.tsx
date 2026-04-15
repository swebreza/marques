'use client';

import { TranscriptionResponse } from '@/types/transcription';
import WordTimeline from './WordTimeline';

interface TranscriptionViewProps {
  transcription: TranscriptionResponse;
}

export default function TranscriptionView({ transcription }: TranscriptionViewProps) {
  const formatDate = (isoString: string): string => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString();
    } catch {
      return isoString;
    }
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Transcription Results</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 text-sm">
          <div>
            <span className="font-semibold text-gray-600">Video ID:</span>
            <p className="text-gray-800 font-mono text-xs">{transcription.video_id}</p>
          </div>
          <div>
            <span className="font-semibold text-gray-600">Duration:</span>
            <p className="text-gray-800">{formatDuration(transcription.duration_seconds)}</p>
          </div>
          <div>
            <span className="font-semibold text-gray-600">Language:</span>
            <p className="text-gray-800 uppercase">{transcription.language_code}</p>
          </div>
        </div>

        <div className="mb-2">
          <span className="font-semibold text-gray-600">Transcribed:</span>
          <p className="text-gray-500 text-xs">{formatDate(transcription.timestamp)}</p>
        </div>
      </div>

      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-3">Full Transcription</h3>
        <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
          <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
            {transcription.transcription_text}
          </p>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-700 mb-3">
          Word-Level Timestamps ({transcription.word_timestamps.length} words)
        </h3>
        <WordTimeline wordTimestamps={transcription.word_timestamps} />
      </div>
    </div>
  );
}

