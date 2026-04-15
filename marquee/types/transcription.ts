export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

export interface TranscriptionResponse {
  video_id: string;
  user_id: string;
  timestamp: string;
  duration_seconds: number;
  transcription_text: string;
  language_code: string;
  word_timestamps: WordTimestamp[];
}

export interface TranscriptionError {
  error: string;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

