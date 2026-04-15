'use client';

import { useState } from 'react';
import { uploadAndTranscribe, UploadProgress } from '@/lib/api';
import { TranscriptionResponse } from '@/types/transcription';

interface VideoUploadProps {
  videoBlob: Blob;
  onTranscriptionComplete: (transcription: TranscriptionResponse) => void;
  onError: (error: string) => void;
}

export default function VideoUpload({
  videoBlob,
  onTranscriptionComplete,
  onError,
}: VideoUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleUpload = async () => {
    try {
      setIsUploading(true);
      setUploadProgress({ loaded: 0, total: 0, percentage: 0 });
      setIsProcessing(false);

      // Convert blob to file
      const videoFile = new File([videoBlob], `recording-${Date.now()}.webm`, {
        type: videoBlob.type || 'video/webm',
      });

      // Upload and transcribe
      const transcription = await uploadAndTranscribe(videoFile, {
        onProgress: (progress) => {
          setUploadProgress(progress);
        },
      });

      setIsUploading(false);
      setIsProcessing(true);
      setUploadProgress(null);

      // Simulate processing time (Flask is already processing)
      await new Promise((resolve) => setTimeout(resolve, 500));

      setIsProcessing(false);
      onTranscriptionComplete(transcription);
    } catch (error) {
      setIsUploading(false);
      setIsProcessing(false);
      setUploadProgress(null);
      onError(error instanceof Error ? error.message : 'Upload failed');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="w-full max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="mb-4">
        <p className="text-sm text-gray-600 mb-2">
          Video size: {formatFileSize(videoBlob.size)}
        </p>
        {uploadProgress && uploadProgress.total > 0 && (
          <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2">
            <div
              className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress.percentage}%` }}
            />
          </div>
        )}
        {uploadProgress && (
          <p className="text-sm text-gray-600">
            Uploading: {uploadProgress.percentage}%
          </p>
        )}
        {isProcessing && (
          <div className="flex items-center gap-2 mt-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
            <p className="text-sm text-gray-600">Processing transcription...</p>
          </div>
        )}
      </div>

      <button
        onClick={handleUpload}
        disabled={isUploading || isProcessing}
        className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {isUploading
          ? 'Uploading...'
          : isProcessing
          ? 'Processing...'
          : 'Upload & Transcribe'}
      </button>
    </div>
  );
}

