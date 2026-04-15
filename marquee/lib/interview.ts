type ScoreBreakdown = {
  communicationScore: number
  technicalScore: number
  problemSolvingScore: number
  roleMatchScore: number
  confidenceScore: number
}

export function buildJobQuestions(jobDescription: string, count: number) {
  const clean = jobDescription.trim()
  const base = [
    `Tell us about your background and why you are a fit for this role.`,
    `Walk through one project that best proves your ability for this job.`,
    `How would you solve a difficult challenge related to this role?`,
    `What would your first 30 days look like in this role?`,
    `Why should we hire you over other candidates for this job?`,
  ]

  const contextual = clean
    ? `Given this JD: "${clean.slice(0, 200)}", explain how your experience maps to it.`
    : base[0]

  const merged = [contextual, ...base.slice(1)]
  return merged.slice(0, Math.max(1, count)).map((text, index) => ({
    questionNumber: index + 1,
    text,
  }))
}

export function scoreFromAnswers(
  role: string,
  answers: Array<{ answerText: string }>
): ScoreBreakdown & {
  overallScore: number
  recommendation: string
  strengths: string[]
  concerns: string[]
} {
  const totalChars = answers.reduce((sum, item) => sum + item.answerText.length, 0)
  const avgChars = answers.length ? totalChars / answers.length : 0
  const technicalScore = Math.min(100, 45 + avgChars / 10)
  const communicationScore = Math.min(100, 40 + avgChars / 12)
  const problemSolvingScore = Math.min(100, 42 + avgChars / 11)
  const roleMatchScore = Math.min(100, role.length * 4 + 40)
  const confidenceScore = Math.min(100, 50 + answers.length * 8)
  const overallScore =
    technicalScore * 0.3 +
    communicationScore * 0.2 +
    problemSolvingScore * 0.2 +
    roleMatchScore * 0.2 +
    confidenceScore * 0.1

  let recommendation = 'No Hire'
  if (overallScore >= 80) recommendation = 'Strong Hire'
  else if (overallScore >= 65) recommendation = 'Hire'
  else if (overallScore >= 50) recommendation = 'Maybe'

  return {
    overallScore,
    communicationScore,
    technicalScore,
    problemSolvingScore,
    roleMatchScore,
    confidenceScore,
    recommendation,
    strengths: [
      'Clear communication in responses',
      'Relevant role understanding',
      'Stable answer quality across questions',
    ],
    concerns: [
      'Need deeper detail in some responses',
      'More concrete examples could improve confidence',
    ],
  }
}
