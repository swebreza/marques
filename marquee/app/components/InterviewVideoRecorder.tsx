'use client';

import { useState, useRef, useEffect } from 'react';
import { uploadAndTranscribe, UploadProgress } from '@/lib/api';
import { TranscriptionResponse } from '@/types/transcription';

interface InterviewVideoRecorderProps {
  questionText: string;
  questionNumber: number;
  onAnswerComplete: (transcription: TranscriptionResponse) => void;
  onError: (error: string) => void;
}

export default function InterviewVideoRecorder({
  questionText: _questionText,
  questionNumber,
  onAnswerComplete,
  onError,
}: InterviewVideoRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isRecorderSupported =
    typeof window !== 'undefined' &&
    !!navigator.mediaDevices &&
    !!window.MediaRecorder;

  const stopStream = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, []);

  const startRecording = async () => {
    try {
      if (!isRecorderSupported) {
        setError('Your browser does not support video recording');
        setHasPermission(false);
        return;
      }
      setError(null);
      
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: true,
      });

      setStream(mediaStream);
      setHasPermission(true);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : 'video/mp4';

      const mediaRecorder = new MediaRecorder(mediaStream, { mimeType });
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setRecordedBlob(blob);
        stopStream();
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(1000);
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error starting recording:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to access camera/microphone. Please check permissions.'
      );
      setHasPermission(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleSaveAndContinue = async () => {
    if (!recordedBlob) return;

    try {
      setIsUploading(true);
      setIsTranscribing(false);
      setUploadProgress({ loaded: 0, total: 0, percentage: 0 });

      const videoFile = new File(
        [recordedBlob],
        `answer-${questionNumber}-${Date.now()}.webm`,
        { type: recordedBlob.type || 'video/webm' }
      );

      // Upload and transcribe
      const transcription = await uploadAndTranscribe(videoFile, {
        onProgress: (progress) => {
          setUploadProgress(progress);
          if (progress.percentage >= 100) {
            setIsUploading(false);
            setIsTranscribing(true);
          }
        },
      });

      setIsTranscribing(false);
      onAnswerComplete(transcription);
    } catch (err) {
      setIsUploading(false);
      setIsTranscribing(false);
      const errorMsg = err instanceof Error ? err.message : 'Upload/transcription failed';
      setError(errorMsg);
      onError(errorMsg);
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (hasPermission === false && !isRecording && !recordedBlob) {
    return (
      <div className="w-full max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-10 border-2 border-red-200">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-red-800 mb-2">Camera Access Required</h3>
            <p className="text-red-600 mb-6">{error || 'Camera/microphone access denied'}</p>
            <button
              onClick={startRecording}
              className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all duration-300 font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
        <div className="mb-6">
          <div className="relative rounded-xl overflow-hidden bg-black shadow-2xl">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full"
              style={{ maxHeight: '500px', objectFit: 'contain' }}
            />
            {isRecording && (
              <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg">
                <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                <span className="font-bold">Recording: {formatTime(recordingTime)}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center gap-6">
          {isUploading && uploadProgress && (
            <div className="w-full max-w-md">
              <div className="w-full bg-gray-200 rounded-full h-3 mb-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-blue-600 to-purple-600 h-3 rounded-full transition-all duration-300 flex items-center justify-end pr-2"
                  style={{ width: `${uploadProgress.percentage}%` }}
                >
                  <span className="text-xs text-white font-semibold">{uploadProgress.percentage}%</span>
                </div>
              </div>
              <p className="text-sm text-gray-600 text-center font-medium">
                Uploading your video...
              </p>
            </div>
          )}

          {isTranscribing && (
            <div className="flex items-center gap-3 text-blue-600 bg-blue-50 px-6 py-3 rounded-xl">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" />
              <span className="font-semibold">Transcribing your answer...</span>
            </div>
          )}

          <div className="flex gap-4 flex-wrap justify-center">
            {!isRecording && !recordedBlob ? (
              <button
                onClick={startRecording}
                className="px-8 py-4 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-xl hover:from-red-700 hover:to-pink-700 transition-all duration-300 font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105 flex items-center gap-2"
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                Start Recording
              </button>
            ) : isRecording ? (
              <button
                onClick={stopRecording}
                className="px-8 py-4 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all duration-300 font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                Stop Recording
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    setRecordedBlob(null);
                    setRecordingTime(0);
                  }}
                  className="px-6 py-3 bg-gray-400 text-white rounded-xl hover:bg-gray-500 transition-all duration-300 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isUploading || isTranscribing}
                >
                  Record Again
                </button>
                <button
                  onClick={handleSaveAndContinue}
                  disabled={isUploading || isTranscribing}
                  className={`
                    px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 transform
                    ${
                      !isUploading && !isTranscribing
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl hover:scale-105'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }
                  `}
                >
                  {isUploading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Uploading...
                    </span>
                  ) : isTranscribing ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Transcribing...
                    </span>
                  ) : (
                    'Save & Continue'
                  )}
                </button>
              </>
            )}
          </div>

          {error && (
            <div className="w-full max-w-md p-4 bg-red-50 border-2 border-red-200 rounded-xl">
              <p className="text-sm text-red-700 font-medium text-center">{error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

