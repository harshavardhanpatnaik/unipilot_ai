# UniPilot AI

> **Your Personal AI Academic Assistant**

UniPilot AI is a specialized academic assistant platform designed to help university and college students prepare for examinations and transform lecture materials into structured, personalized learning resources.

---

## 1. Primary AI Workspaces

UniPilot AI consists of two primary AI workspaces:

1. **Exam Rescue Agent**
   - Syllabus and previous examination question paper ingestion.
   - Evidence-based topic ranking and frequency analysis.
   - Personalized study timetables calibrated against available daily hours.
   - Practice MCQs, test evaluation, and weak-area identification.

2. **Lecture-to-Learning Agent**
   - Ingestion of multiple media formats: Audio (MP3, WAV, M4A), Video (MP4), PDFs, PPT/PPTX presentations.
   - Source-grounded content extraction and transcription.
   - Generation of Smart Notes, Quick Summaries, Flashcards, MCQs, Viva Questions, and Technical Diagrams.
   - Knowledge evaluation and topic-wise revision recommendations.

---

## 2. Bring-Your-Own-Key (BYOK) Architecture

UniPilot AI strictly implements a **student-owned BYOK architecture**:
- Every authenticated student configures their own LLM provider (Google Gemini, OpenRouter, Groq, or compatible endpoints), selects their preferred model, and supplies their own API key.
- **Zero Shared LLM Keys:** The platform does not use a developer-owned shared API key fallback.
- **Server-Side Security:** Student API keys are encrypted at rest using AES-256-GCM. Keys are never transmitted to frontend logs, browser storage, or client responses.

---

## 3. Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS (Custom Multi-Colour Design Tokens), React Router v6, Axios, Lucide Icons.
- **Backend:** Node.js, Express.js (Modular App/Server separation), Helmet, CORS, Dotenv.
- **Database:** MongoDB & Mongoose (Isolated user-level tenancy).
- **AI Orchestration (Phases 5+):** LangChain.js & LangGraph.js.
- **Testing:** Node.js Test Runner (`node:test`, `node:assert`), Supertest.

---

## 4. System Architecture

```mermaid
graph TD
    Client["React Frontend (Vite + Tailwind)"] -->|"HTTPS / REST (with X-Request-Id)"| Gateway["Express API Gateway (/api/v1)"]
    Gateway -->|"Security & CORS"| Middleware["Helmet, CORS, Safe Logger, Error Handler"]
    Middleware --> Controller["Controllers & Services"]
    Controller --> DB[(MongoDB Database)]
    Controller -.->|"Phase 4+ BYOK"| BYOK["User-Specific Decrypted Key"]
    BYOK -.->|"Phase 5+ AI Workflows"| LLM["External LLM Providers (Gemini, OpenRouter, Groq)"]
```

---

## 5. Getting Started

### Prerequisites
- Node.js `>= 18.0.0`
- npm `>= 9.0.0`
- MongoDB local instance or MongoDB Atlas URI

### Installation

1. **Clone the repository and install dependencies:**
   ```bash
   # Install backend dependencies
   cd backend
   npm install

   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

2. **Configure Environment Variables:**
   ```bash
   # In backend/
   copy .env.example .env
   ```

3. **Start Development Servers:**
   ```bash
   # In backend terminal:
   npm run dev

   # In frontend terminal:
   npm run dev
   ```

4. **Verify Health:**
   - Frontend: [http://localhost:5173](http://localhost:5173)
   - Backend API: [http://localhost:5000/api/v1/health](http://localhost:5000/api/v1/health)

---

## 6. Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── config/          # Centralized environment & database configuration
│   │   ├── controllers/     # Request handlers (Health, etc.)
│   │   ├── middleware/      # Error handler, 404, safe request logger
│   │   ├── models/          # Mongoose data schemas (Phase 2+)
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & health checks
│   │   ├── utils/           # AppError, safe logger, standardized response helpers
│   │   ├── validators/      # Request validation schemas (Phase 2+)
│   │   ├── app.js           # Express application initialization
│   │   └── server.js        # Server entry point & graceful shutdown
│   ├── tests/               # Automated backend test suites
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── assets/          # Static assets & graphics
│   │   ├── components/      # Common & UI atomic components
│   │   ├── context/         # React state context (Phase 2+)
│   │   ├── hooks/           # Custom React hooks
│   │   ├── layouts/         # Root & navigation layouts
│   │   ├── pages/           # Application views (Home, NotFound, etc.)
│   │   ├── routes/          # React Router route registry
│   │   ├── services/        # Reusable Axios API client foundation
│   │   ├── styles/          # Tailwind CSS directives & color tokens
│   │   ├── utils/           # Frontend utilities
│   │   ├── App.jsx          # Root application component with ErrorBoundary
│   │   └── main.jsx         # React DOM entry point
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── prompts/                 # Architectural specifications & phase documentation
├── .env.example             # Root environment template
├── .gitignore               # Strict secret & build exclusion rules
├── CHANGELOG.md             # Semantic release history
├── PROGRESS.md              # Milestone & phase tracking
└── README.md
```

---

## 7. Current Project Status

- **Phase 1: Project Foundation (Completed)**
  - Frontend initialized with Vite, React, Tailwind CSS, Error Boundary, and API client.
  - Backend initialized with Express, configuration validation, safe request logging with secret redaction, 404 handling, centralized error handling, and health endpoints.
  - 100% of automated foundation tests passing.
- **Phase 2: Authentication (Pending Approval)**

---

## 8. License

License undecided. Proprietary / academic project.

