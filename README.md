# BriefReady

AI-powered Project Brief Generator that converts unstructured client project requests into structured, editable project briefs.

## Current Status: Phase 1 — Foundation

Implemented in Phase 1:
- React + Vite + TypeScript + Tailwind CSS frontend scaffold with live backend health check
- Python FastAPI backend scaffold with modular layout and `GET /api/health`
- Supabase PostgreSQL schema template (`supabase/schema.sql`)
- Environment variable templates (`.env.example`) without exposing secrets
- `.gitignore` and project documentation

Not yet implemented (planned for Phases 2–6):
- Gemini API structured extraction (`google-genai`) and deterministic quote verification
- Supabase CRUD persistence
- Split-view editable brief workspace, deliverables checklist, and clarification questions
- ReportLab PDF export

## Approved Architecture Decisions

- **Frontend:** React + Vite + TypeScript + Tailwind CSS
- **Backend:** Python FastAPI
- **Authentication:** Skipped for MVP
- **Input:** Text input only for initial MVP (file upload deferred)
- **AI:** Gemini API via the official `google-genai` SDK (`GEMINI_MODEL` env-configurable)
- **Database:** Supabase (PostgreSQL)
- **PDF Export:** Python ReportLab

## Folder Structure

```text
NEXORA/
├── backend/
│   ├── app/
│   │   ├── routers/       # API route handlers (health.py in Phase 1)
│   │   ├── schemas/       # Pydantic models (Phase 2+)
│   │   ├── services/      # Gemini, quote verifier, Supabase, PDF (Phase 2+)
│   │   ├── utils/         # Shared helpers
│   │   ├── config.py      # Environment settings via pydantic-settings
│   │   └── main.py        # FastAPI app factory and CORS setup
│   ├── tests/             # pytest suite (test_health.py in Phase 1)
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/           # Typed API client
│   │   ├── components/    # Reusable UI components (Phase 4+)
│   │   ├── pages/         # Route-level pages (Phase 4+)
│   │   ├── types/         # Shared TypeScript types
│   │   ├── App.tsx        # Phase 1 shell with API health check
│   │   ├── index.css      # Tailwind CSS entry
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── supabase/
│   └── schema.sql         # briefs table, indexes, and updated_at trigger
├── docs/                  # Sample client requests & notes (upcoming)
├── .gitignore
└── README.md
```

## Local Setup (Windows PowerShell)

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify:
- Health endpoint: `http://127.0.0.1:8000/api/health`
- Interactive docs: `http://127.0.0.1:8000/docs`

Run backend tests:
```powershell
python -m pytest
```

### 2. Frontend (React + Vite + TypeScript + Tailwind)

In a separate terminal:
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Verify:
- Open `http://localhost:5173` — the Phase 1 page should report `Connected to BriefReady API (v0.1.0)`.

### 3. Supabase Schema (for Phase 3)

Run `supabase/schema.sql` in the Supabase SQL Editor when ready to connect persistence.

## Security Notes

- Never commit `.env` files.
- Never put `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in `frontend/.env`.
- `GET /api/health` only exposes boolean readiness flags (`gemini_configured`, `supabase_configured`) and never returns secret values.
