export interface Question {
  number: number;
  text: string;
}

export interface InterviewAnswer {
  questionNumber: number;
  questionText: string;
  videoBlob?: Blob;
  transcription?: TranscriptionData;
}

export interface TranscriptionData {
  video_id: string;
  user_id: string;
  timestamp: string;
  duration_seconds: number;
  transcription_text: string;
  language_code: string;
  word_timestamps: Array<{
    word: string;
    start: number;
    end: number;
  }>;
}

export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead' | 'executive';

export type InterviewState =
  | 'idle'
  | 'role_selected'
  | 'experience_selected'
  | 'resume_uploaded'
  | 'questions_loading'
  | 'questions_ready'
  | 'q1_display'
  | 'q1_recording'
  | 'q1_saving'
  | 'q1_uploading'
  | 'q1_transcribing'
  | 'q1_complete'
  | 'q2_display'
  | 'q2_recording'
  | 'q2_saving'
  | 'q2_uploading'
  | 'q2_transcribing'
  | 'q2_complete'
  | 'q3_display'
  | 'q3_recording'
  | 'q3_saving'
  | 'q3_uploading'
  | 'q3_transcribing'
  | 'q3_complete'
  | 'evaluating'
  | 'evaluation_complete'
  | 'error';

