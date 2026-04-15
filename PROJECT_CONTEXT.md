## Project Context and Flow

This document gives a **complete, end‑to‑end overview** of the `marquees` workspace, covering:

- **High‑level architecture**
- **Frontend (Next.js) flows** for:
  - Simple video transcription
  - AI‑powered interview experience
- **Backend (Flask) responsibilities**
- **Data contracts and types**
- **How the pieces talk to each other**

The workspace contains **two main projects**:

- `marquee/` – Next.js 16 + React 19 frontend
- `video_transcript/` – Flask backend for transcription, resume parsing, question generation, and interview evaluation

---

## 1. High‑Level Architecture

- **Frontend**: `marquee/`
  - Next.js 16 app router (`app/` directory)
  - TypeScript + Tailwind CSS for UI
  - MediaRecorder API in the browser to record video answers
  - Uses **Next.js API routes** as a *proxy layer* to the Flask backend
  - Core user flows:
    - Standalone **video transcription** (home page)
    - **AI interview** (multi‑step flow: role → experience → resume → questions → video answers → evaluation)

- **Backend**: `video_transcript/`
  - Flask REST API
  - Uses **FFmpeg** to extract audio from video
  - Uses **Whisper** (local model) for transcription with word‑level timestamps
  - Additional endpoints for:
    - Resume parsing
    - Question generation
    - Candidate evaluation
    - Health checks

- **Communication pattern**:
  - Browser ↔ Next.js API routes (`/api/...`) over HTTP
  - Next.js API routes ↔ Flask API (`http://localhost:5000/api/...`) over HTTP
  - All **heavy lifting** (transcription / parsing / evaluation) happens in the Flask backend.

Environment variables tie them together:

- In `marquee/`:
  - `NEXT_PUBLIC_FLASK_API_URL=http://localhost:5000` (or other Flask base URL)
- In `video_transcript/`:
  - `NEXTJS_API_URL` (where to send processed data back, if used)
  - `WHISPER_MODEL`, `MAX_FILE_SIZE_MB`, etc.

---

## 2. Frontend (marquee/) – Structure and Responsibilities

### 2.1. High‑Level Structure

- `package.json`
  - Next.js app with scripts:
    - `dev` – Start dev server
    - `build` – Build for production
    - `start` – Start production server
    - `lint` – Run ESLint
  - Dependencies: `next`, `react`, `react-dom`, `recharts`, TypeScript + Tailwind tooling

- `app/`
  - `layout.tsx` – Root layout
  - `globals.css` – Global styles
  - `page.tsx` – Home page (entry point to transcription app + link to AI interview)
  - `interview/page.tsx` – Full AI interview flow UI
  - `components/` – Shared UI components
  - `api/` – Next.js API routes that proxy to Flask

- `lib/api.ts`
  - **Client‑side helper functions** for calling the Next.js API routes:
    - `uploadAndTranscribe`
    - `checkFlaskHealth`
    - `generateQuestions`
    - `uploadResume`
    - `evaluateCandidate`

- `types/`
  - `transcription.ts` – Shape of transcription responses, errors, and upload progress
  - `interview.ts` – Interview questions, interview state, and related types
  - `evaluation.ts` – Evaluation response and resume upload response

### 2.2. Home Page Flow (`app/page.tsx`)

**Goal**: Present the app and provide a direct link into the AI interview flow.

- Component: `Home` (`app/page.tsx`)
- State:
  - `state: AppState` – `'idle' | 'recording' | 'recorded' | 'uploading' | 'transcribed' | 'error'`
  - `videoBlob: Blob | null`
  - `transcription: TranscriptionResponse | null`
  - `error: string | null`
- Key handlers:
  - `handleRecordingComplete(blob)`
    - Stores the recorded `Blob`
    - Moves app state to `'recorded'`
  - `handleTranscriptionComplete(transcriptionData)`
    - Stores final `TranscriptionResponse`
    - Moves app state to `'transcribed'`
  - `handleError(errorMessage)`
    - Stores error message and sets state `'error'`
  - `handleReset()`
    - Clears all state and returns to `'idle'`

The current UI of `Home` focuses on:

- Hero section with title **“Video Transcription App”**
- Subtitle describing capabilities
- Prominent CTA button linking to `/interview`:
  - `"Start AI Interview →"`

> Note: While `VideoRecorder`, `VideoUpload`, and `TranscriptionView` are imported, the current rendered JSX focuses on the hero + link to interview. The transcription‑specific components are available for more detailed flows and are documented in the original `README.md`.

### 2.3. Interview Page Flow (`app/interview/page.tsx`)

This is the **core multi‑step AI interview experience**.

Key concepts:

- `InterviewState` (from `types/interview.ts`):
  - States like:
    - `'idle'`
    - `'experience_selected'`
    - `'resume_uploaded'`
    - `'questions_loading'`
    - `'q1_display'`, `'q1_recording'`, `'q1_saving'`, `'q1_uploading'`, `'q1_transcribing'`, `'q1_complete'`
    - Same pattern for `q2` and `q3`
    - `'evaluating'`
    - `'evaluation_complete'`
    - `'error'`

- Other pieces of state in `InterviewPage`:
  - `role: string`
  - `experienceLevel: ExperienceLevel | null`
  - `resumeData: ResumeUploadResponse | null`
  - `questions: Question[]`
  - `transcriptions: TranscriptionResponse[]`
  - `evaluation: EvaluationResponse | null`
  - `error: string | null`
  - `currentQuestionIndex: number`

#### 2.3.1. High‑Level User Journey

1. **Select Role**
   - Initial state: `'idle'`
   - UI: `RoleSelector` component
   - When the user picks a role:
     - `handleRoleSelected(selectedRole)`
       - Sets `role`
       - Moves state to `'experience_selected'`

2. **Select Experience Level**
   - State: `'experience_selected'`
   - UI: `ExperienceLevelSelector`
   - On selection:
     - `handleExperienceSelected(level)`
       - Sets `experienceLevel`
       - Moves state to `'resume_uploaded'` (ready for resume upload)

3. **Upload Resume**
   - State: `'resume_uploaded'`
   - UI: `ResumeUpload`
   - When a resume is successfully parsed:
     - `handleResumeUploaded(resume: ResumeUploadResponse)`:
       - Saves `resumeData`
       - Sets state to `'questions_loading'`
       - Calls `generateQuestions(role, experienceLevel, resume.resume_text)` via `lib/api.ts`
       - On success:
         - Stores `questions`
         - Moves state to `'q1_display'`
       - On failure:
         - Sets `error`, moves state to `'error'`

4. **Answer Interview Questions (Video)**
   - States cover `q1_*`, `q2_*`, and `q3_*` flows:
     - `qN_display`, `qN_recording`, `qN_saving`, `qN_uploading`, `qN_transcribing`, `qN_complete`
   - UI:
     - `QuestionCard` – shows question text and progress (current / total)
     - `InterviewVideoRecorder` – handles recording and sending answers
   - Each time a question answer is fully handled:
     - `handleAnswerComplete(transcription: TranscriptionResponse)`:
       - Appends transcription to `transcriptions`
       - Advances `currentQuestionIndex`
       - If there are more questions:
         - Updates state to show the next question (e.g. `'q2_display'`)
       - If all questions are answered:
         - Proceeds to evaluation (see next step)

5. **Evaluation**
   - After final question answered:
     - State becomes `'evaluating'`
   - `evaluateCandidate` is called from `lib/api.ts` with:
     - `role`
     - `resumeData!.resume_text`
     - `questions`
     - `transcriptions`
   - `lib/api.ts` formats transcriptions into payload shape expected by Flask.
   - On success:
     - Stores `evaluation`
     - State moves to `'evaluation_complete'`
   - On error:
     - Sets `error`, moves state to `'error'`

6. **Results Display**
   - State: `'evaluation_complete'`
   - UI: `EvaluationResults`
     - Displays:
       - Overall fit score
       - Hire recommendation
       - Strengths and weaknesses
       - Score breakdown (technical, communication, problem solving, cultural fit)
       - Detailed analysis text

7. **Error Handling & Reset**
   - State: `'error'`
   - UI: Error card with message and “Start Over” button
   - Reset button:
     - Clears role, experience level, resume, questions, transcriptions, evaluation
     - Sets `currentQuestionIndex` back to `0`
     - Sets state back to `'idle'`

#### 2.3.2. `renderContent()` Switch

- Central `renderContent` function maps `InterviewState` to UI:
  - `'idle'` → `RoleSelector`
  - `'experience_selected'` → `ExperienceLevelSelector`
  - `'resume_uploaded'` → `ResumeUpload`
  - `'questions_loading'` → Loading screen with spinner
  - `q1_*`, `q2_*`, `q3_*` states → `QuestionCard` + `InterviewVideoRecorder`
  - `'evaluating'` → Evaluation loading screen
  - `'evaluation_complete'` → `EvaluationResults`
  - `'error'` → Error screen + reset button

This makes the interview page a **finite state machine** driven by user actions and backend results.

---

## 3. Next.js API Layer (marquee/app/api)

These API routes act as a **proxy/adapter** between the browser and the Flask backend, centralizing CORS, URLs, and error handling.

### 3.1. `/api/transcribe` (`app/api/transcribe/route.ts`)

- `POST`:
  - Reads `formData` from the request (includes `video`, and optional `user_id`)
  - Forwards it to `${FLASK_API_URL}/api/transcribe`
  - Does **not** set `Content-Type` manually (lets `fetch` handle the multipart boundary)
  - On success: returns JSON from Flask (a `TranscriptionResponse`)
  - On error: maps Flask error into `{ error: string }` with appropriate HTTP status

- `OPTIONS`:
  - Sends CORS headers: allows `POST, OPTIONS` with `Content-Type` header from any origin.

### 3.2. `/api/evaluate` (`app/api/evaluate/route.ts`)

- `POST`:
  - Expects JSON body (role, resume_text, questions, transcriptions)
  - Forwards to `${FLASK_API_URL}/api/evaluate` as JSON
  - On success: returns evaluation data
  - On error: wraps Flask error into consistent JSON error payload

- `OPTIONS`:
  - Standard CORS preflight handling.

### 3.3. `/api/generate-questions` (`app/api/generate-questions/route.ts`)

- `POST`:
  - Reads JSON body: `role`, `experience_level`, `resume_text`
  - Forwards to `${FLASK_API_URL}/api/generate-questions`
  - Includes defensive parsing:
    - If Flask returns invalid JSON, logs raw text and returns a descriptive error
  - On non‑OK response, surfaces Flask error content
  - On network/connection issues:
    - If error message indicates connection failure (e.g., `ECONNREFUSED`), responds with:
      - `503` and `Cannot connect to Flask backend. Please ensure Flask server is running on port 5000.`

- `OPTIONS`:
  - CORS preflight as above.

### 3.4. `/api/parse-resume` (`app/api/parse-resume/route.ts`)

- `POST`:
  - Reads `formData` (resume file)
  - Forwards to `${FLASK_API_URL}/api/parse-resume`
  - Returns parsed resume as JSON or error response

- `OPTIONS`:
  - CORS preflight.

### 3.5. `/api/health` (`app/api/health/route.ts`)

- `GET`:
  - Calls `${FLASK_API_URL}/health` with a 5‑second timeout
  - If Flask responds with non‑OK: returns `{ status: 'unhealthy' }` and HTTP `503`
  - On success: passes through Flask JSON content
  - On error (e.g., timeout or connection issue):
    - Returns `{ status: 'unhealthy', error: 'Flask backend not reachable' }` with `503`

---

## 4. Frontend Client API Helpers (`marquee/lib/api.ts`)

`lib/api.ts` is the **single client‑side integration point** for UI components.

### 4.1. `uploadAndTranscribe(videoFile, options)`

- Uses `XMLHttpRequest` rather than `fetch` to support **upload progress tracking**.
- Builds `FormData` with:
  - `video`
  - Optional `user_id`
- Sends `POST` to `${API_BASE_URL}/api/transcribe`:
  - `API_BASE_URL`:
    - `''` in browser (path‑relative to current Next.js origin)
    - `'http://localhost:3000'` on server‑side
- Listens for:
  - `progress` events on `xhr.upload` to emit `UploadProgress`:
    - `{ loaded, total, percentage }`
  - `load` event:
    - On `2xx` – parses `TranscriptionResponse`
    - On non‑`2xx` – attempts to parse error JSON, else uses generic message
  - `error` event – network failures
  - `abort` event – manual cancellation

### 4.2. `checkFlaskHealth()`

- `GET` to `${API_BASE_URL}/api/health`
- Returns `true` if response.ok, otherwise `false`.

### 4.3. `generateQuestions(role, experienceLevel, resumeText?)`

- `POST` to `${API_BASE_URL}/api/generate-questions` with JSON:
  - `{ role, experience_level: experienceLevel, resume_text: resumeText || '' }`
- On success: returns `data.questions || []`
- On error: throws descriptive `Error`

### 4.4. `uploadResume(file, onProgress?)`

- **Parallel to `uploadAndTranscribe`**, but targets `/api/parse-resume`.
- Uses `XMLHttpRequest` with progress tracking.
- Returns `ResumeUploadResponse`:
  - `{ resume_text, file_name }`

### 4.5. `evaluateCandidate(role, resumeText, questions, transcriptions)`

- Prepares formatted transcription payload:
  - Each transcription mapped to:
    - `{ question_number, text, transcription_text }`
- Sends `POST` to `${API_BASE_URL}/api/evaluate` with JSON:
  - `{ role, resume_text: resumeText, questions, transcriptions: formattedTranscriptions }`
- On success: returns `EvaluationResponse`
- On error: throws `Error` with clear message.

---

## 5. Shared Types (marquee/types)

### 5.1. Transcription Types (`types/transcription.ts`)

- `WordTimestamp`
  - `{ word: string; start: number; end: number; }`
- `TranscriptionResponse`
  - `video_id: string`
  - `user_id: string`
  - `timestamp: string`
  - `duration_seconds: number`
  - `transcription_text: string`
  - `language_code: string`
  - `word_timestamps: WordTimestamp[]`
- `TranscriptionError`
  - `{ error: string }`
- `UploadProgress`
  - `{ loaded: number; total: number; percentage: number }`

### 5.2. Interview Types (`types/interview.ts`)

- `Question`
  - `{ number: number; text: string }`
- `InterviewAnswer`
  - Ties question metadata to optional recorded data + transcription
- `TranscriptionData`
  - Mirrors `TranscriptionResponse` structure (used within interview context)
- `ExperienceLevel`
  - `'entry' | 'mid' | 'senior' | 'lead' | 'executive'`
- `InterviewState`
  - Complete union of all states used in `InterviewPage` and its subflows.

### 5.3. Evaluation Types (`types/evaluation.ts`)

- `EvaluationResponse`
  - `fit_score: number`
  - `recommendation: 'Hire' | 'Maybe' | 'No Hire'`
  - `strengths: string[]`
  - `weaknesses: string[]`
  - `technical_skills: string`
  - `communication_skills: string`
  - `detailed_analysis: string`
  - `score_breakdown`:
    - `{ technical_skills, communication_skills, problem_solving, cultural_fit }`
- `ResumeUploadResponse`
  - `{ resume_text: string; file_name: string }`

---

## 6. Backend (video_transcript/) – Responsibilities and Flow

### 6.1. Overview

The `video_transcript` project exposes a **Flask API** that performs:

- Video transcription (Whisper + FFmpeg)
- Resume parsing
- Question generation
- Candidate evaluation
- Health checks

Key information from `video_transcript/README.md`:

- All processing is **local**:
  - Runs Whisper on your machine
  - Uses FFmpeg for audio extraction
  - No external transcription API keys required
- Model is configurable via `WHISPER_MODEL`
- Larger models → more accurate but slower and more RAM‑intensive

### 6.2. Core Endpoints (Logical Responsibilities)

> Note: Only `/api/transcribe` and `/health` are fully detailed in the README; others are described conceptually. Next.js proxies expect corresponding matching endpoints.

- **`POST /api/transcribe`**
  - Input:
    - Multipart form data:
      - `video` (required) – video file
      - `user_id` (optional) – user identifier
  - Internal processing:
    1. Save uploaded video
    2. Use FFmpeg to extract audio
    3. Run Whisper to transcribe audio with timestamps
    4. Format results into unified JSON response
  - Output:
    - `TranscriptionResponse` matching `types/transcription.ts`

- **`POST /api/parse-resume`**
  - Input:
    - Multipart form data:
      - `resume` file
  - Responsibility:
    - Extract readable text from the resume and return:
      - `{ resume_text, file_name }`
  - The Next.js API route `/api/parse-resume` expects this shape.

- **`POST /api/generate-questions`**
  - Input:
    - JSON:
      - `role`
      - `experience_level`
      - `resume_text`
  - Responsibility:
    - Generate a list of interview questions tailored to:
      - Role
      - Experience level
      - Resume content
  - Output:
    - `{ questions: Question[] }` – consumed by `generateQuestions` in `lib/api.ts`

- **`POST /api/evaluate`**
  - Input:
    - JSON:
      - `role`
      - `resume_text`
      - `questions`
      - `transcriptions` (with `question_number`, `text`, `transcription_text`)
  - Responsibility:
    - Evaluate the candidate:
      - Combine resume + question prompts + spoken answers
      - Use AI model(s) to produce fit scores and feedback
  - Output:
    - `EvaluationResponse` matching `types/evaluation.ts`

- **`GET /health`**
  - Simple health check endpoint
  - Returns a JSON payload to indicate whether the service is up and healthy.

### 6.3. Server Startup Flow

- Usual dev/run commands:
  - Install dependencies using **UV**:
    - `uv venv`
    - `uv pip install -r requirements.txt`
  - Set environment via `.env`:
    - Copy `.env.example` → `.env`
    - Fill `NEXTJS_API_URL`, `WHISPER_MODEL`, etc.
  - Run server:
    - `uv run python app.py`
    - Or activate `.venv` and run `python app.py`
  - By default server listens on `http://localhost:5000`.

---

## 7. End‑to‑End Flow Summaries

### 7.1. Raw Video Transcription Flow

1. User navigates to `/` (home page) in the browser.
2. UI (optionally) lets them:
   - Record a video (using `VideoRecorder`).
   - Upload the recorded video for transcription (using `VideoUpload`).
3. Browser calls `uploadAndTranscribe(videoFile)` in `lib/api.ts`.
4. `uploadAndTranscribe`:
   - Builds `FormData` and sends `POST /api/transcribe` (Next.js).
5. Next.js `/api/transcribe` route:
   - Forwards request to Flask `/api/transcribe`.
6. Flask:
   - Extracts audio using FFmpeg
   - Runs Whisper on the audio
   - Returns `TranscriptionResponse` JSON.
7. Next.js:
   - Passes response back to browser.
8. Browser:
   - Updates UI (e.g., `TranscriptionView`) showing:
     - Full transcription text
     - Word‑level timeline (via `WordTimeline`)
     - Possibly additional metadata (duration, language, etc.).

### 7.2. AI‑Powered Interview Flow

1. User clicks **“Start AI Interview →”** on `/`.
2. Browser navigates to `/interview`.
3. `InterviewPage` renders:
   - State: `'idle'`
   - Shows `RoleSelector`.
4. User selects role:
   - `handleRoleSelected` sets `role`, moves state to `'experience_selected'`.
5. User selects experience level:
   - `handleExperienceSelected` sets `experienceLevel`, state `'resume_uploaded'`.
6. User uploads resume:
   - `ResumeUpload` uses `uploadResume` (`lib/api.ts`) → `POST /api/parse-resume` → Flask.
   - On success:
     - `handleResumeUploaded` saves `ResumeUploadResponse`.
     - State becomes `'questions_loading'`.
7. `handleResumeUploaded` triggers **question generation**:
   - Calls `generateQuestions(role, experienceLevel, resume.resume_text)`:
     - `POST /api/generate-questions` (Next.js) → Flask `/api/generate-questions`.
   - Flask returns tailored `questions`.
   - State becomes `'q1_display'`.
8. For each question:
   - `QuestionCard` shows the question text.
   - `InterviewVideoRecorder` guides user to:
     - Record their answer.
     - Upload answer via `uploadAndTranscribe` or equivalent flow.
   - When transcription is ready:
     - `handleAnswerComplete` is invoked with a `TranscriptionResponse`.
     - Response is stored in `transcriptions`.
     - If more questions remain:
       - `currentQuestionIndex++`
       - State transitions to next `qN_display`.
     - If final question was answered:
       - State becomes `'evaluating'`.
9. Evaluation:
   - `evaluateCandidate` sends:
     - Role + resume text + list of questions + formatted transcriptions
     - To `/api/evaluate` (Next.js) → Flask `/api/evaluate`.
   - Flask performs AI evaluation and returns `EvaluationResponse`.
10. Results:
    - State becomes `'evaluation_complete'`.
    - `EvaluationResults` displays:
      - Fit score + recommendation
      - Strengths/weaknesses
      - Skill descriptions and breakdown.
11. On any error:
    - State becomes `'error'`.
    - Error UI shows message and lets user reset.

---

## 8. How to Extend or Modify the System

This section outlines the **intended extension points** so future changes keep the flow consistent.

- **Add new interview question types**:
  - Update `Question` type if needed.
  - Extend Flask `/api/generate-questions` logic.
  - `InterviewPage` will automatically handle more than 3 questions due to index‑based logic, as long as states and UI components are generalized.

- **Add new evaluation dimensions**:
  - Extend `EvaluationResponse` in `types/evaluation.ts`.
  - Update Flask `/api/evaluate`.
  - Enhance `EvaluationResults` to show new fields.

- **Swap or augment transcription model**:
  - Change Whisper model or plug in another engine in Flask.
  - As long as the Flask `/api/transcribe` response matches `TranscriptionResponse`, frontend stays unchanged.

- **Change backend URL or deployment target**:
  - Update `NEXT_PUBLIC_FLASK_API_URL` in `marquee/.env.local`.
  - Ensure CORS and `/health` endpoint work in the new environment.

---

## 9. Quick Mental Model

- Think of `marquee/` as:
  - **State machine + UI shell**, managing the user journey and rendering screens.
  - **Thin networking layer** (Next.js API + `lib/api.ts`) that forwards work to Flask and normalizes responses.

- Think of `video_transcript/` as:
  - **Compute engine**, doing all CPU/GPU heavy tasks:
    - Transcription
    - Parsing
    - Generating questions
    - Scoring candidates

As long as **contracts (types + endpoints)** are respected, you can evolve UI/UX or backend models independently.

