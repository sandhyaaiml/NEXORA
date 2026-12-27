# NEXORA – BriefReady

### From Unstructured Client Requests to Clear, Verified Project Briefs

NEXORA – BriefReady is an AI-powered project brief generation platform that transforms unstructured client requests into structured, editable and reviewable project briefs.

It helps developers, freelancers, project managers and teams understand client requirements, identify missing decisions and reduce misunderstandings before starting a project.

## Live Application

- **Frontend:** https://nexora-frontend-4mzv.onrender.com
- **Backend API:** https://nexora-5qgy.onrender.com
- **GitHub Repository:** https://github.com/sandhyaaiml/NEXORA

## Core Features

### 1. Flexible Input
- Paste unstructured client requests.
- Upload supported project documents (where enabled).
- Process project requirements through AI.

### 2. AI-Powered Requirement Extraction
- Gemini-powered requirement extraction.
- Identify project title and objectives.
- Extract target audience and functional requirements.
- Identify deadlines and budgets when provided.
- Avoid inventing information that the client has not supplied.

### 3. Editable Project Brief
- Review extracted requirements.
- Edit generated brief information.
- Identify unclear or missing information.
- Prepare a structured project brief for human review.

### 4. Evidence-Linked Validation
- Connect extracted requirements with supporting phrases from the original request.
- Identify unsupported or mismatched claims.
- Mark uncertain information for confirmation.

### 5. Impact-Based Missing-Decision Prioritisation
- Identify unanswered project decisions.
- Evaluate their potential impact on scope, cost, timeline, security and delivery.
- Explain why certain decisions require earlier clarification.

### 6. Dependency-Aware Clarification
- Identify relationships between project decisions.
- Generate related clarification questions.
- Help users understand how one decision can affect another.

### 7. Request Version Comparison
- Compare updated client requests.
- Identify added requirements.
- Identify removed requirements.
- Highlight modified requirements.

### 8. Backend and API
- Python FastAPI backend.
- REST API communication.
- Gemini integration.
- Supabase integration where configured.

### 9. User Experience
- Clean and accessible interface.
- New Brief workflow.
- Structured requirement presentation.
- Human review before finalising project requirements.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React |
| Build Tool | Vite |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Python |
| API Framework | FastAPI |
| AI Integration | Google Gemini |
| AI SDK | google-genai |
| Database | Supabase PostgreSQL |
| PDF Generation | ReportLab |
| Testing | Pytest |
| Deployment | Render |
| Version Control | Git and GitHub |

## System Architecture

```text
       CLIENT REQUEST
              |
              v
      REACT FRONTEND
              |
              v
       FASTAPI BACKEND
              |
              v
       GEMINI AI SERVICE
              |
              v
   REQUIREMENT EXTRACTION
              |
              v
    EVIDENCE VALIDATION
              |
              v
   MISSING DECISION ANALYSIS
              |
              v
 DEPENDENCY-AWARE QUESTIONS
              |
              v
   REQUEST VERSION COMPARISON
              |
              v
     EDITABLE PROJECT BRIEF
              |
              v
       FINAL REVIEW
              |
              v
        PDF EXPORT
```

## Local Installation

### Prerequisites

- Python 3.10 or newer (as required by the project dependencies).
- Node.js and npm.
- Git.
- Gemini API key.
- Supabase credentials if database functionality is enabled.

### 1. Clone Repository

```bash
git clone https://github.com/sandhyaaiml/NEXORA.git
cd NEXORA
```

### 2. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the environment on Windows:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create your environment file:

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables in `.env`.

Start the backend:

```bash
python -m uvicorn app.main:app --reload --port 8000
```

Backend API:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
```

Create the frontend environment file:

```powershell
Copy-Item .env.example .env
```

Configure the backend API URL according to the frontend environment configuration.

Start the frontend:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

## Testing

Backend tests:

```bash
cd backend
python -m pytest
```

Frontend production build:

```bash
cd frontend
npm install
npm run build
```

Record the actual test results and successful end-to-end test scenarios before submission.

## Improvements Delivered After Round 2

The final release focuses on three major improvements committed during Round 2:

1. Evidence-Linked Validation
2. Impact-Based Missing-Decision Prioritisation
3. Dependency-Aware Questions and Request Comparison

The final implementation and testing evidence for each improvement should be documented in the release submission.

## Security

- API keys must be stored in backend environment variables.
- Never commit `.env` files.
- Never expose Gemini or Supabase service-role credentials in frontend code.
- Validate user inputs before processing.
- Review AI-generated information before using it as a final client requirement.

## Future Roadmap

- Improved document processing.
- More advanced requirement validation.
- Enhanced project risk analysis.
- Better client collaboration workflows.
- Additional export formats.
- Improved request history and comparison.
- Expanded automated testing.

## Project Purpose

NEXORA – BriefReady aims to bridge the communication gap between clients and development teams by transforming unclear project requests into structured, traceable and actionable requirements.

**Clear Requirements. Better Decisions. Smarter Projects.**
