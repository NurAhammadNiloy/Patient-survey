# AI Patient Survey Workspace

## Overview
- **Problem:** Quickly collect pre-op patient information with consistent validation while simulating a patient conversation.
- **Solution:** A full-stack survey workspace with multi-step validation, AI-powered patient chat, AI autofill of answers, red-flag highlighting, and a print-friendly review.

## Features
- **V1 Survey:** Sectioned wizard, autosave drafts, required-field gating, submit lock/read-only, review + print.
- **AI Patient Chatbot:** Simulated patient that replies from the applied scenario/profile; chat history persists per case.
- **AI Autofill:** Uses chat + profile to propose answers; shows coverage stats and missing-required quick navigation.
- **Red Flags:** Deterministic badges for ALLERGY/OSA/ANTICOAG/FASTING based on answers, visible in header and review.
- **Scenarios & Profile:** Apply pre-built scenarios to seed a patient profile; shows profile panel.
- **Empty/Loading UX:** Skeletons and friendly placeholders across dashboard, survey, chat, review, and profile.

## Tech Stack
- **Frontend:** React 18, Vite, TypeScript, Tailwind-merge utilities, Radix UI primitives, React Query.
- **Backend:** Node.js, Express, TypeScript, Prisma, Vitest, Zod validation.
- **Database:** SQLite by default (Prisma); adaptable to Postgres via `schema.postgres.prisma`.
- **AI:** OpenAI Chat Completions (model configurable via env).

## Setup
Requirements: Node 18+, npm, and a Postgres database reachable via `DATABASE_URL`.

```bash
# Install dependencies
npm install

# Copy env template and edit values
cp backend/.env.example backend/.env

# Run prisma migrations (Postgres) and seed
cd backend
npm run prisma:migrate
npm run prisma:seed
cd ..

# Start both backend + frontend
npm run dev

# Build all
npm run build

# Lint all
npm run lint

# Tests (backend)
npm run test  # uses backend/.env.test
```

## Environment Variables (backend/.env)
| Variable | Description | Example |
| --- | --- | --- |
| `DATABASE_URL` | Prisma connection string (Postgres) | `postgresql://user:pass@host:5432/db` |
| `OPENAI_API_KEY` | OpenAI API key | `sk-...` |
| `OPENAI_MODEL` | Chat model name | `gpt-4o` |
| `FRONTEND_ORIGIN` | Allowed origin for CORS | `http://localhost:5173` |
| `PORT` | Backend port | `4000` |

_No root `.env` is required; frontend uses relative `/api` proxy._

## Demo Flow (2–3 minutes)
1. **Dashboard:** Create a new case; note empty-state call-to-action.
2. **Apply Scenario:** Open the case, select a scenario, and apply to load the profile panel.
3. **Survey Wizard:** Step through sections, see required markers and autosave state, then navigate next/prev.
4. **Chat:** Ask the patient; observe typed/typing states and persisted history.
5. **Autofill:** From Chat, run "Autofill survey"; confirm overwrite warning; watch coverage stats update.
6. **Red Flags:** Trigger allergies/OSA/anticoag/fasting answers and see badges in header + review.
7. **Review/Print:** Switch to Review tab; verify grouped answers, missing warnings, and print-ready layout.
8. **Submit:** Submit the case; confirm read-only lock across survey, chat, autofill, and scenario apply.

## AI Safety
- Patient chatbot is simulated and constrained to scenario facts.
- No medical advice, diagnosis, or treatment is provided; for training/demo use only.

## Troubleshooting
- **Frontend 404 to /api:** Check `FRONTEND_ORIGIN` and dev server ports; ensure backend is running on `PORT` and CORS matches.
- **Prisma errors (enums/relations):** Ensure `DATABASE_URL` points to Postgres and `prisma/schema.prisma` is used; re-run `npm run prisma:migrate && npm run prisma:seed` in `backend/`.
- **Vitest / Prisma P1012 during tests:** Set `DATABASE_URL` to a valid Postgres URL (protocol `postgresql://`), ensure the DB is reachable, then rerun `npm run test`.
- **OpenAI errors / 401:** Ensure `OPENAI_API_KEY` is set and model name is valid.
- **Build failures (TypeScript):** Run `npm run lint` to surface typing issues; ensure Node 18+.
- **Chat/autofill stalled:** Confirm backend logs; retry after verifying network and API key.
- **Submitted case still editable:** Refresh to ensure latest status; submit locks survey/chat/autofill/scenario actions.

## Scripts
- `npm run dev` — start backend and frontend concurrently.
- `npm run build` — build backend then frontend.
- `npm run lint` — lint backend then frontend.
- `npm run test` — backend Vitest suite.
- `npm run prisma:migrate` (backend) — apply Prisma migrations.
- `npm run prisma:seed` (backend) — seed scenarios/questions.
- `npm run start` (backend) — run compiled server.
- `npm run dev --workspace frontend` — Vite dev server.

## Manual QA Checklist
- Create a new case from dashboard (empty state CTA works).
- Apply a scenario and see profile populate.
- Chat with patient; history persists on reload; loading/typing states appear.
- Run Autofill from chat; coverage stats update; answers appear in Survey/Review.
- Red flags show for allergy/OSA/anticoag/fasting responses in header + review.
- Required fields block Next/Submit; missing required counter works.
- Submit locks survey, chat, autofill, and scenario apply; shows Submitted badge.
- Review tab groups answers, highlights missing, and prints cleanly.
- Empty states render for survey (no questions), chat (no messages), profile (no scenario), review (no answers), dashboard (no cases).
- Reload after saving or submitting preserves answers/status.
