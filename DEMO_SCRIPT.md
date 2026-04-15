# College Hiring Platform Demo Script

## Setup

1. Start Docker Desktop.
2. From workspace root:
   - `npm run dev`
3. In second terminal:
   - `cd marquee`
   - `npm run prisma:generate`
   - `npm run prisma:migrate -- --name init`
   - `npm run seed`

## Demo Flow

1. Open `http://localhost:3000`
2. Login as employer:
   - `employer@demo.com`
   - `password123`
3. Create job/JD or use seeded job.
4. Generate invite for `candidate@demo.com`.
5. Copy invite URL.
6. Logout employer.
7. Login as candidate:
   - `candidate@demo.com`
   - `password123`
8. Open invite URL and start interview.
9. Answer all questions and submit.
10. Logout candidate.
11. Login employer and open result detail page.
12. Present score parameters:
    - overall_score
    - communication_score
    - technical_score
    - problem_solving_score
    - role_match_score
    - confidence_score
    - recommendation
    - strengths
    - concerns
    - answer evidence
