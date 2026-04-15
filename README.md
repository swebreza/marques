# Marquees Workspace

Monorepo with 3 local services:

- `marquee` - Next.js app (landing page, auth, employer/candidate flows)
- `video_transcript` - Flask app (video processing/transcription/evaluation routes)
- `postgres` - Docker PostgreSQL for local database

---

## Prerequisites

- Node.js 18+
- npm
- Python 3.9+
- `uv` (`pip install uv` or [official installer](https://docs.astral.sh/uv/))
- Docker Desktop (or Docker Engine + Compose)

---

## Repository Structure

```text
marquees/
├─ package.json                 # root scripts (run all services)
├─ docker-compose.yml           # local postgres
├─ marquee/                     # Next.js app
│  ├─ app/
│  ├─ prisma/
│  ├─ .env
│  └─ .env.example
└─ video_transcript/            # Flask app
   ├─ app.py
   ├─ services/
   ├─ .env
   └─ .env.example
```

---

## Environment Setup

### 1) Next.js app env (`marquee/.env`)

Copy:

```bash
cd marquee
cp .env.example .env
```

Minimum required values:

```env
NEXT_PUBLIC_FLASK_API_URL=http://127.0.0.1:5000
DATABASE_URL=postgresql://hiring_platform:hiring_platform_password@localhost:5432/hiring_platform?schema=public
JWT_SECRET=replace_with_long_random_secret
```

Notes:

- `DATABASE_URL` must match Docker Postgres credentials.
- `JWT_SECRET` required for login/session cookies.
- Most other keys in `.env.example` optional for local college demo.

### 2) Flask app env (`video_transcript/.env`)

Copy:

```bash
cd ../video_transcript
cp .env.example .env
```

Recommended local values:

```env
NEXTJS_API_URL=http://localhost:3000/api/transcriptions
WHISPER_MODEL=base
MAX_FILE_SIZE_MB=500
FLASK_ENV=development
```

Notes:

- If evaluation/AI routes use Gemini in your setup, also set `GEMINI_API_KEY`.
- `WHISPER_MODEL=base` gives good speed/quality balance for local.

---

## Run All Services At Once (single command)

From workspace root (`marquees/`):

```bash
npm install
npm run dev
```

What root `npm run dev` does:

1. `docker compose up -d postgres`
2. starts Next.js dev server (`marquee`) on `http://localhost:3000`
3. starts Flask app (`video_transcript`) on `http://localhost:5000`

Root helpers:

- `npm run db:up` - start postgres only
- `npm run db:down` - stop postgres
- `npm run db:logs` - follow postgres logs

---

## Run Services Individually

### A) Postgres only

From root:

```bash
npm run db:up
```

### B) Next.js only

From root:

```bash
npm run dev:marquee
```

Or from `marquee/`:

```bash
npm install
npm run dev
```

### C) Flask only

From root:

```bash
npm run dev:video
```

Or from `video_transcript/`:

```bash
uv run python app.py
```

---

## First-Time Database Initialization (Prisma)

After postgres up and `marquee/.env` configured:

```bash
cd marquee
npm install
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run seed
```

Demo seed users:

- Employer: `employer@demo.com` / `password123`
- Candidate: `candidate@demo.com` / `password123`

Optional:

```bash
npm run prisma:studio
```

---

## Local URLs

- App (Next.js): `http://localhost:3000`
- Flask API: `http://localhost:5000`
- Postgres: `localhost:5432`

---

## Quick Product Walkthrough

1. Login as employer.
2. Create job + JD.
3. Create invite for candidate email.
4. Login as candidate and open invite link.
5. Complete interview.
6. Login as employer and open results.

---

## Troubleshooting

### Docker not running

Error like pipe/engine not found means Docker Desktop off.
Fix: start Docker Desktop, run `npm run db:up`.

### DB connection errors

Check:

- postgres container healthy (`npm run db:logs`)
- `DATABASE_URL` matches docker credentials
- migrations executed

### Flask not starting

Check:

- `uv` installed
- Python version compatible (3.9-3.12 recommended)
- `video_transcript/.env` exists

### Next app auth fails

Check `JWT_SECRET` in `marquee/.env` is set and non-empty.
