# Marquee — Official Project Documentation

**Version:** 1.0  
**Last updated:** February 2025

---

## Table of Contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [Project: Marquee (Next.js)](#3-project-marquee-nextjs)
4. [Project: Video Transcript (Flask + UV)](#4-project-video-transcript-flask--uv)
5. [API Reference](#5-api-reference)
6. [Environment & Configuration](#6-environment--configuration)
7. [Development & Deployment](#7-development--deployment)
8. [Troubleshooting](#8-troubleshooting)
9. [Licenses & Dependencies](#9-licenses--dependencies)

---

## 1. Overview

**Marquee** is an AI-powered interview platform that lets candidates:

- Record video answers to role-specific questions
- Get real-time transcription with word-level timestamps (Whisper)
- Receive an AI evaluation (Google Gemini) based on resume and spoken answers

The system is split into two projects:

| Project           | Role                    | Stack                          |
|-------------------|-------------------------|--------------------------------|
| **marquee**       | Web app + API gateway   | Next.js 16, React 19, TypeScript, Tailwind CSS |
| **video_transcript** | Backend API + AI/transcription | Flask, Whisper, FFmpeg, Google Gemini, **UV** (Python) |

**High-level flow:**

1. User selects role and experience level → uploads resume (PDF/DOCX).
2. Backend generates 3 interview questions (Gemini) from role + resume.
3. User records a video answer for each question in the browser.
4. Each video is sent to the backend → audio extracted (FFmpeg) → transcribed (Whisper).
5. After all 3 answers, backend evaluates candidate (Gemini) and returns fit score, recommendation, strengths/weaknesses, and score breakdown.

---

## 2. Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Browser (User)                                   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  MARQUEE (Next.js — localhost:3000)                                      │
│  • Pages: / (home), /interview (AI interview flow)                       │
│  • API routes proxy to Flask (transcribe, health, generate-questions,    │
│    evaluate, parse-resume)                                               │
│  • No direct Flask calls from browser; all via Next.js API               │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                    NEXT_PUBLIC_FLASK_API_URL (default: http://localhost:5000)
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  VIDEO_TRANSCRIPT (Flask — localhost:5000)                               │
│  • Python 3.9+ with UV (venv + dependency management)                   │
│  • FFmpeg: video → audio extraction                                      │
│  • Whisper: audio → text + word timestamps                                │
│  • Gemini: question generation + candidate evaluation                    │
│  • Resume parsing: PDF/DOCX → text (PyPDF2, python-docx)                 │
└─────────────────────────────────────────────────────────────────────────┘
```

**Data flow (interview):**

- Role + experience + resume text → **generate-questions** (Flask/Gemini) → 3 questions.
- For each question: browser records video → **transcribe** (Next.js → Flask: FFmpeg + Whisper) → transcription with word timestamps.
- Role + resume text + questions + 3 transcriptions → **evaluate** (Flask/Gemini) → evaluation JSON.

---

## 3. Project: Marquee (Next.js)

### 3.1 Purpose

- Serve the web UI (home + interview flow).
- Act as the only backend the browser talks to; proxy all interview-related requests to the Flask app.

### 3.2 Prerequisites

- **Node.js 18+** and npm
- Flask backend (**video_transcript**) running at `http://localhost:5000` (or value of `NEXT_PUBLIC_FLASK_API_URL`)

### 3.3 Setup

```bash
cd marquee
npm install
```

Create `marquee/.env.local`:

```env
NEXT_PUBLIC_FLASK_API_URL=http://localhost:5000
```

Start dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 3.4 Structure

```
marquee/
├── app/
│   ├── api/                    # Next.js API routes (proxy to Flask)
│   │   ├── transcribe/route.ts  # POST → Flask /api/transcribe
│   │   ├── health/route.ts      # GET → Flask /health
│   │   ├── generate-questions/route.ts
│   │   ├── evaluate/route.ts
│   │   └── parse-resume/route.ts
│   ├── components/
│   │   ├── EvaluationResults.tsx
│   │   ├── ExperienceLevelSelector.tsx
│   │   ├── InterviewVideoRecorder.tsx
│   │   ├── QuestionCard.tsx
│   │   ├── ResumeUpload.tsx
│   │   ├── RoleSelector.tsx
│   │   ├── TranscriptionView.tsx
│   │   ├── VideoRecorder.tsx
│   │   ├── VideoUpload.tsx
│   │   └── WordTimeline.tsx
│   ├── interview/page.tsx       # AI interview flow
│   ├── page.tsx                 # Home (link to interview)
│   ├── layout.tsx
│   └── globals.css
├── lib/
│   └── api.ts                   # Client API helpers (transcribe, health, generateQuestions, uploadResume, evaluateCandidate)
├── types/
│   ├── evaluation.ts
│   ├── interview.ts
│   └── transcription.ts
├── package.json
├── next.config.ts
└── tsconfig.json
```

### 3.5 Main Features

- **Home:** Link to “Start AI Interview”.
- **Interview flow (state machine):**
  - Select role → Select experience level (entry / mid / senior / lead / executive) → Upload resume (PDF/DOCX).
  - Backend generates 3 questions; user records one video per question.
  - After each recording: upload → transcribe (via Flask) → show transcription; then next question or evaluation.
  - After 3 answers: evaluation request → display fit score, recommendation, strengths/weaknesses, score breakdown (technical, communication, problem solving, cultural fit).

### 3.6 Scripts

| Command        | Description              |
|----------------|--------------------------|
| `npm run dev`  | Start Next.js dev server |
| `npm run build`| Production build         |
| `npm start`    | Run production server    |
| `npm run lint` | Run ESLint               |

---

## 4. Project: Video Transcript (Flask + UV)

**Note:** This project uses **UV** for Python environment and dependency management (see [UV](https://github.com/astral-sh/uv)).

### 4.1 Purpose

- Transcribe video to text with word-level timestamps (Whisper).
- Generate interview questions (Gemini).
- Evaluate candidates from resume + transcriptions (Gemini).
- Parse resume files (PDF/DOCX) to text.

### 4.2 Prerequisites

- **Python 3.9–3.12** (3.13 may have compatibility issues with some deps)
- **UV** package manager
- **FFmpeg** on PATH
- **GEMINI_API_KEY** for question generation and evaluation

### 4.3 UV Setup (Recommended)

Install UV:

**Windows (PowerShell):**

```powershell
irm https://astral.sh/uv/install.ps1 | iex
```

**Linux/macOS:**

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Create venv and install dependencies with UV:

```bash
cd video_transcript
uv venv
uv pip install -r requirements.txt
```

Alternatively, use lockfile (if you use `pyproject.toml` as source of truth):

```bash
uv sync --no-install-project
```

Run the app with UV (no need to activate venv):

```bash
uv run python app.py
```

Or activate then run:

```bash
.venv\Scripts\activate   # Windows
source .venv/bin/activate # Linux/macOS
python app.py
```

Server runs at **http://localhost:5000**.

### 4.4 Structure

```
video_transcript/
├── app.py                 # Flask app and routes
├── config.py              # Config from env (Whisper, file sizes, Gemini, etc.)
├── pyproject.toml         # Project metadata and dependencies (UV/pip)
├── uv.lock                # UV lockfile
├── requirements.txt      # Pip-style dependencies
├── .env.example
├── services/
│   ├── gemini_service.py  # Gemini: question generation + evaluation
│   ├── transcription.py # Whisper transcription + word timestamps
│   └── video_processor.py # FFmpeg: extract audio, duration, cleanup
└── utils/
    ├── resume_parser.py   # PDF/DOCX → text
    └── validators.py      # File validation and secure filenames
```

### 4.5 Endpoints (Flask)

| Method | Path                   | Description |
|--------|------------------------|-------------|
| POST   | `/api/transcribe`      | Upload video → extract audio → transcribe → return JSON (word_timestamps, etc.) |
| GET    | `/health`              | Health check (status, whisper_model) |
| POST   | `/api/generate-questions` | JSON: role, experience_level, resume_text → 3 questions |
| POST   | `/api/evaluate`        | JSON: role, resume_text, questions, transcriptions → evaluation |
| POST   | `/api/parse-resume`    | Multipart: resume file (PDF/DOCX) → resume_text |

### 4.6 Whisper Models

Controlled by `WHISPER_MODEL` in `.env`:

| Model   | Size (approx) | Speed   | Accuracy |
|--------|----------------|--------|----------|
| tiny   | ~75 MB         | Fastest| Lowest   |
| base   | ~150 MB        | Fast   | Good (default) |
| small  | ~500 MB        | Medium | Better  |
| medium | ~750 MB        | Slower | High    |
| large  | ~1.5 GB        | Slowest| Highest |

Model is downloaded on first use.

### 4.7 Gemini (video_transcript)

- **Question generation:** 3 questions from role + experience level + optional resume text.
- **Evaluation:** Fit score (0–100), recommendation (Hire / Maybe / No Hire), strengths, weaknesses, technical/communication assessments, score breakdown.
- **Model selection:** If `GEMINI_MODEL` is set, that model is tried first; otherwise the service auto-detects a working model via `genai.list_models()` and a short test call. See `GEMINI_MODEL_FIX.md` for details and fallback order.

---

## 5. API Reference

### 5.1 Next.js API (called by frontend)

Base URL in browser: same origin (e.g. `http://localhost:3000`). These routes proxy to Flask.

#### POST `/api/transcribe`

- **Request:** `multipart/form-data`: `video` (file), optional `user_id`.
- **Response (200):** JSON with `video_id`, `user_id`, `timestamp`, `duration_seconds`, `transcription_text`, `language_code`, `word_timestamps` (array of `{ word, start, end }`).
- **Errors:** 400 (invalid/missing file), 413 (too large), 500.

#### GET `/api/health`

- **Response (200):** `{ status, service?, whisper_model? }` from Flask.
- **Errors:** 503 if Flask is unreachable.

#### POST `/api/generate-questions`

- **Request body (JSON):** `role` (string), `experience_level` (string), optional `resume_text`.
- **Response (200):** `{ questions: [ { number, text }, ... ] }` (3 questions).
- **Errors:** 400, 500, 503 (e.g. Flask not running).

#### POST `/api/evaluate`

- **Request body (JSON):** `role`, `resume_text`, `questions` (array), `transcriptions` (array of objects with `question_number`, `text` or `transcription_text`).
- **Response (200):** Evaluation object (see below).
- **Errors:** 400, 500.

#### POST `/api/parse-resume`

- **Request:** `multipart/form-data`: `resume` (PDF or DOCX).
- **Response (200):** `{ resume_text, file_name }`.
- **Errors:** 400, 413, 500.

### 5.2 Evaluation response shape (TypeScript)

```ts
interface EvaluationResponse {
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
```

### 5.3 Calling Flask directly (optional)

If you call Flask at `http://localhost:5000` (e.g. from another service):

- **Transcribe:** `POST /api/transcribe` with `multipart/form-data` (`video`, optional `user_id`).
- **Health:** `GET /health`.
- **Generate questions:** `POST /api/generate-questions` with JSON `role`, `experience_level`, `resume_text`.
- **Evaluate:** `POST /api/evaluate` with JSON `role`, `resume_text`, `questions`, `transcriptions`.
- **Parse resume:** `POST /api/parse-resume` with `multipart/form-data` (`resume`).

CORS is set for `http://localhost:3000` and `http://127.0.0.1:3000` on `/api/*`.

---

## 6. Environment & Configuration

### 6.1 Marquee (Next.js)

| Variable                     | Description                          | Default              |
|-----------------------------|--------------------------------------|----------------------|
| `NEXT_PUBLIC_FLASK_API_URL` | Flask backend base URL               | `http://localhost:5000` |

Set in `marquee/.env.local`.

### 6.2 Video Transcript (Flask)

Set in `video_transcript/.env` (copy from `.env.example`).

| Variable                 | Description                          | Default / Note        |
|--------------------------|--------------------------------------|------------------------|
| `NEXTJS_API_URL`         | Next.js API URL (optional)           | `http://localhost:3000/api/transcriptions` |
| `WHISPER_MODEL`          | Whisper model size                   | `base`                 |
| `MAX_FILE_SIZE_MB`       | Max video upload (MB)                | `500`                  |
| `MAX_RESUME_SIZE_MB`     | Max resume upload (MB)               | `10`                   |
| `TEMP_DIR`               | Temp directory for uploads/audio     | Empty = `./temp`       |
| `FLASK_ENV`              | `development` / `production`         | `development`         |
| `GEMINI_API_KEY`         | Google Gemini API key                | **Required** for Q&A and evaluation |
| `GEMINI_MODEL`           | Override Gemini model                | Empty = auto-detect   |

---

## 7. Development & Deployment

### 7.1 Local development (both projects)

1. **Start Flask (video_transcript):**
   ```bash
   cd video_transcript
   uv run python app.py
   ```
   Ensure `.env` has `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`).

2. **Start Next.js (marquee):**
   ```bash
   cd marquee
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) and use “Start AI Interview”.

### 7.2 Production build (Marquee)

```bash
cd marquee
npm run build
npm start
```

Set `NEXT_PUBLIC_FLASK_API_URL` to your deployed Flask URL.

### 7.3 FFmpeg

Required for video_transcript. Must be on PATH.

- **Windows:** e.g. `choco install ffmpeg` or install from [ffmpeg.org](https://ffmpeg.org/download.html).
- **Linux:** e.g. `sudo apt-get install ffmpeg`.
- **macOS:** `brew install ffmpeg`.

Verify: `ffmpeg -version`.

---

## 8. Troubleshooting

### Marquee (Next.js)

- **“Cannot connect to Flask backend” / 503:** Ensure video_transcript is running on port 5000 and `NEXT_PUBLIC_FLASK_API_URL` matches (no trailing slash).
- **Upload/transcribe fails:** Check browser network tab; confirm Flask `/api/transcribe` and `/health` respond when called from the same machine.

### Video Transcript (Flask)

- **FFmpeg not found:** Install FFmpeg and ensure it’s on PATH; restart terminal/IDE.
- **Whisper / transcription errors:** Try smaller `WHISPER_MODEL` (e.g. `tiny` or `base`); ensure enough disk space and RAM.
- **Gemini “model not found” / 404:** Leave `GEMINI_MODEL` empty for auto-detect, or set a model your key can use (e.g. `gemini-1.5-flash`). See `video_transcript/GEMINI_MODEL_FIX.md`.
- **UV / dependency issues:** Prefer `uv pip install -r requirements.txt`; use Python 3.11 or 3.12 if you hit compatibility issues with `openai-whisper` or other packages.

### Camera / recording

- Grant camera and microphone to the site; use HTTPS if required by the browser for media devices.

---

## 9. Licenses & Dependencies

- **Marquee:** Next.js, React, Tailwind CSS, Recharts — see `marquee/package.json` and respective licenses.
- **Video Transcript:** Flask (BSD), OpenAI Whisper (MIT), FFmpeg (LGPL/GPL), Google Gemini SDK — see `video_transcript/requirements.txt` and `pyproject.toml`.

Transcription runs locally (Whisper); the only external API used by the backend is Google Gemini (question generation and evaluation). Resume and video files are processed on the server and temporary files are removed after use.

---

*End of official documentation.*
