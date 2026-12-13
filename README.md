# AICareerCopilot

**AICareerCopilot** is a full-stack AI career guidance platform built with **FastAPI**, **SQLAlchemy** (MySQL 8.0+ with automatic SQLite fallback), **React**, **Tailwind CSS**, and the **Google Gemini API (`google-genai`)**.

It provides user authentication, career profile management, PDF/DOCX resume parsing and ATS analysis, personalized career path & skill gap analysis, multi-week learning roadmaps with progress tracking, conversational AI career coaching, live remote job search, and AI mock interview practice.

---

## Core Features

1. **User Registration & Authentication**
   - Email/password registration and login with salted `bcrypt` password hashing and JWT bearer tokens.
   - Automatic user profile initialization and strict per-user data isolation across all endpoints.
2. **Personalized Command Dashboard**
   - Aggregated Career Readiness Score (`0–100`) calculated from profile completeness, resume ATS score, roadmap progress, and mock interview averages.
   - Dynamic next-step recommendations and live AI/database status visibility.
3. **Profile & Career Preferences**
   - Manage full name, education, current role, years of experience, target industry, preferred locations, bio, skills, technical interests, and career goals.
4. **AI Career Coach (`/coach`)**
   - Conversational career mentor grounded in the user's saved profile, latest resume analysis, and active roadmap, with persisted chat history.
5. **Resume & ATS Analyzer (`/resume`)**
   - Upload `.pdf` or `.docx` resumes for text extraction (`pypdf`, `python-docx`), heuristic skill detection, ATS & career-fit scoring, strengths/weaknesses, actionable bullet improvements, and resume history management.
6. **Career Recommendations & Skill Gap Analysis (`/career`)**
   - Role matching against target trajectories with salary ranges, market growth trends, fit rationale, missing skills, key responsibilities, and one-click roadmap creation.
7. **Personalized Learning Roadmaps (`/roadmap`)**
   - Generate 2–24 week structured curricula with weekly themes, objectives, curated resource links, capstone mini-projects, interactive task checkboxes, and saved roadmap switching/deletion.
8. **Job Role Recommendations (`/jobs`)**
   - Live remote engineering job search powered by the Remotive public API with skill-chip quick filters and direct employer links (plus external job portal links if the live feed is unreachable).
9. **AI Mock Interview Simulator (`/interview`)**
   - Configurable role, difficulty (`Junior`, `Mid-Level`, `Senior`), and question count (`3–7`), structured answer grading (`0–100`), strengths, improvement areas, model answer outlines, and reviewable past sessions.

---

## Tech Stack

- **Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0, PyMySQL, Passlib/Bcrypt, Python-JOSE (JWT), `google-genai`, `pypdf`, `python-docx`
- **Frontend:** React 18, Vite 5, React Router v6, Tailwind CSS 3, Lucide Icons
- **Database:** MySQL 8.0+ (primary) or SQLite (`backend/career_copilot.db` automatic fallback)
- **Testing:** Pytest + FastAPI `TestClient`

---

## Architecture & Folder Structure

```text
AICareerCopilot/
├── pytest.ini
├── README.md
└── backend/
    ├── .env.example
    ├── requirements.txt
    ├── run.py
    ├── schema.sql
    ├── tests/
    │   ├── conftest.py
    │   └── test_api.py
    └── app/
        ├── config.py
        ├── database.py
        ├── main.py
        ├── models/          # SQLAlchemy ORM models (User, Profile, Resume, CareerRecommendation, Roadmap, InterviewSession, ChatMessage)
        ├── routers/         # FastAPI route handlers (auth, profile, resume, career, roadmap, interview, jobs, chat, dashboard)
        ├── schemas/         # Pydantic v2 request/response schemas
        ├── services/        # ai_service.py (google-genai), auth_service.py, job_service.py, resume_parser.py
        └── utils/           # security.py (bcrypt & JWT helpers)
└── frontend/
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js       # Proxies /api, /career, /health, /docs to http://127.0.0.1:8000
    └── src/
        ├── App.jsx
        ├── context/AuthContext.jsx
        ├── services/api.js
        ├── components/      # AppLayout, Sidebar, Header, Navbar, AiModeBanner, AiErrorAlert
        └── pages/           # Landing, Login, Register, Dashboard, CareerCoach, ResumeAnalyzer, CareerRecommendations, Roadmap, Jobs, MockInterview, ProfileSettings
```

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure values as needed:

| Variable | Description | Example / Default |
|---|---|---|
| `DATABASE_URL` | SQLAlchemy database URI | `mysql+pymysql://root:password@localhost:3306/career_copilot` |
| `SECRET_KEY` | Secret key for JWT signing | Strong random string |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT lifetime in minutes | `1440` |
| `GEMINI_API_KEY` | Google Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey) | *(empty by default — required for AI endpoints)* |
| `GEMINI_MODEL` | Gemini model ID | `gemini-2.5-flash` |

> **Note:** Never commit `backend/.env` or expose `GEMINI_API_KEY` in frontend code. If `GEMINI_API_KEY` is missing or invalid, AI endpoints return HTTP `503`/`502` with clear configuration instructions instead of fabricated responses.

---

## Database Setup

- **Automatic SQLite Fallback (Zero-Setup Local Dev):** If MySQL is not running or `DATABASE_URL` cannot be reached within 2 seconds, the backend automatically initializes and uses `backend/career_copilot.db`.
- **MySQL 8.0+ (Optional):**
  1. Run `backend/schema.sql` in MySQL to create the `career_copilot` database and tables (or create the empty `career_copilot` database and let SQLAlchemy initialize tables on startup).
  2. Set `DATABASE_URL=mysql+pymysql://<user>:<password>@localhost:3306/career_copilot` in `backend/.env`.

---

## Installation & Startup

### 1. Backend Setup & Run

```powershell
# From repository root (AICareerCopilot/)
python -m venv backend\venv
backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Configure environment variables
Copy-Item backend\.env.example backend\.env
# Edit backend\.env to set SECRET_KEY and GEMINI_API_KEY

# Start FastAPI server (runs on http://127.0.0.1:8000)
backend\venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend Setup & Run

```powershell
# In a second terminal
cd frontend
npm install
npm run dev
```

Open **http://127.0.0.1:5173** in your browser.

---

## API Overview

Interactive Swagger UI is available at **http://127.0.0.1:8000/docs** (or `/docs` through the Vite dev server).

- `GET /health` & `GET /api/v1/ai/status` — Database and Gemini AI configuration status
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`
- `GET /api/v1/profile/me`, `PUT /api/v1/profile/me`
- `GET /api/v1/dashboard/overview`
- `POST /api/v1/chat/message`, `GET /api/v1/chat/history`, `DELETE /api/v1/chat/history`
- `POST /api/v1/resume/upload`, `GET /api/v1/resume/history`, `GET /api/v1/resume/{id}`, `DELETE /api/v1/resume/{id}`
- `POST /api/v1/career/` (also `/career`), `GET /api/v1/career/history`
- `POST /api/v1/roadmap/generate`, `GET /api/v1/roadmap/current`, `GET /api/v1/roadmap/history`, `GET /api/v1/roadmap/{id}`, `POST /api/v1/roadmap/toggle-task`, `DELETE /api/v1/roadmap/{id}`
- `POST /api/v1/interview/start`, `POST /api/v1/interview/evaluate`, `GET /api/v1/interview/history`, `GET /api/v1/interview/{id}`, `DELETE /api/v1/interview/{id}`
- `GET /api/v1/jobs/?query=...&limit=...`

---

## Running Automated Tests

```powershell
# Backend test suite (uses an isolated temporary SQLite database)
backend\venv\Scripts\python.exe -m pytest -v

# Frontend production build check
cd frontend
npm run build
```
