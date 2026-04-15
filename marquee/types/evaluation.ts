export interface EvaluationResponse {
  fit_score: number;
  recommendation: 'Hire' | 'Maybe' | 'No Hire';
  strengths: string[];
  weaknesses: string[];
  technical_skills: string;
  communication_skills: string;
  detailed_analysis: string;
  score_breakdown: {
    technical_skills: number;
    communication_skills: number;
    problem_solving: number;
    cultural_fit: number;
  };
}

export interface ResumeUploadResponse {
  resume_text: string;
  file_name: string;
}

