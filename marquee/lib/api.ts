import { TranscriptionResponse, TranscriptionError, UploadProgress } from '@/types/transcription';
import { Question, ExperienceLevel } from '@/types/interview';
import { EvaluationResponse, ResumeUploadResponse } from '@/types/evaluation';

// Use Next.js API route instead of calling Flask directly
const API_BASE_URL = typeof window !== 'undefined' ? '' : 'http://localhost:3000';

export interface UploadOptions {
  onProgress?: (progress: UploadProgress) => void;
  userId?: string;
}

/**
 * Upload video file and get transcription
 */
export async function uploadAndTranscribe(
  videoFile: File,
  options: UploadOptions = {}
): Promise<TranscriptionResponse> {
  const formData = new FormData();
  formData.append('video', videoFile);
  if (options.userId) {
    formData.append('user_id', options.userId);
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    // Track upload progress
    if (options.onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          options.onProgress!({
            loaded: e.loaded,
            total: e.total,
            percentage: Math.round((e.loaded / e.total) * 100),
          });
        }
      });
    }

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response: TranscriptionResponse = JSON.parse(xhr.responseText);
          resolve(response);
        } catch (error) {
          reject(new Error('Failed to parse response'));
        }
      } else {
        try {
          const error: TranscriptionError = JSON.parse(xhr.responseText);
          reject(new Error(error.error || 'Upload failed'));
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error during upload'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload aborted'));
    });

    xhr.open('POST', `${API_BASE_URL}/api/transcribe`);
    xhr.send(formData);
  });
}

/**
 * Check if Flask backend is healthy (via Next.js API route)
 */
export async function checkFlaskHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Generate interview questions for a role
 */
export async function generateQuestions(
  role: string,
  experienceLevel: ExperienceLevel,
  resumeText?: string
): Promise<Question[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/generate-questions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role,
        experience_level: experienceLevel,
        resume_text: resumeText || '',
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate questions');
    }

    const data = await response.json();
    return data.questions || [];
  } catch (error) {
    throw new Error(
      error instanceof Error ? error.message : 'Failed to generate questions'
    );
  }
}

/**
 * Upload resume file and extract text
 */
export async function uploadResume(
  file: File,
  onProgress?: (progress: UploadProgress) => void
): Promise<ResumeUploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('resume', file);

    const xhr = new XMLHttpRequest();

    // Track upload progress
    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          onProgress({
            loaded: e.loaded,
            total: e.total,
            percentage: Math.round((e.loaded / e.total) * 100),
          });
        }
      });
    }

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response: ResumeUploadResponse = JSON.parse(xhr.responseText);
          resolve(response);
        } catch (error) {
          reject(new Error('Failed to parse response'));
        }
      } else {
        try {
          const error: { error: string } = JSON.parse(xhr.responseText);
          reject(new Error(error.error || 'Upload failed'));
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error during upload'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload aborted'));
    });

    xhr.open('POST', `${API_BASE_URL}/api/parse-resume`);
    xhr.send(formData);
  });
}

/**
 * Evaluate candidate based on resume and transcriptions
 */
export async function evaluateCandidate(
  role: string,
  resumeText: string,
  questions: Question[],
  transcriptions: TranscriptionResponse[]
): Promise<EvaluationResponse> {
  try {
    // Format transcriptions for evaluation
    const formattedTranscriptions = transcriptions.map((transcription, index) => ({
      question_number: index + 1,
      text: transcription.transcription_text,
      transcription_text: transcription.transcription_text,
    }));

    const response = await fetch(`${API_BASE_URL}/api/evaluate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role,
        resume_text: resumeText,
        questions,
        transcriptions: formattedTranscriptions,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to evaluate candidate');
    }

    const evaluation: EvaluationResponse = await response.json();
    return evaluation;
  } catch (error) {
    throw new Error(
      error instanceof Error ? error.message : 'Failed to evaluate candidate'
    );
  }
}

