# PHASE 01 – PROJECT FOUNDATION
## Roadmap mapping: Phase 1 + Phase 2

Act as a senior MERN stack architect and engineer. Initialize the UniPilot AI project and implement its backend foundation.

### 1. Mandatory documentation reading – DO NOT SKIP

Before doing anything, inspect the repository and completely read the actual contents of these files:

**Inside `prompts/`:**
1. `prompts/PROJECT.md`
2. `prompts/REQUIREMENTS.md`
3. `prompts/AGENTS.md`
4. `prompts/ARCHITECTURE.md`
5. `prompts/TECH_STACK.md`
6. `prompts/DESIGN_SYSTEM.md`
7. `prompts/API_DOCUMENTATION.md`
8. `prompts/SECURITY.md`
9. `prompts/DATABASE_SCHEMA.md`
10. `prompts/AI_AGENT_DESIGN.md`
11. `prompts/FOLDER_STRUCTURE.md`
12. `prompts/DEVELOPMENT_ROADMAP.md`
13. `prompts/IMPLEMENTATION_RULES.md`
14. `prompts/AGENT_WORKFLOW.md`
15. `prompts/PHASE_EXECUTION_TEMPLATE.md`
16. `prompts/ERROR_HANDLING.md`
17. `prompts/ENVIRONMENT_SETUP.md`
18. `prompts/TEST_PLAN.md`
19. `prompts/PROGRESS.md`
20. `prompts/CHANGELOG.md`
21. `prompts/README.md`

**Root files:**
22. `.env.example`
23. `.gitignore`

Also read this execution prompt completely: `phase_prompts/PHASE_01_FOUNDATION.md`.

Do not merely check filenames. Read the contents and use them as implementation instructions. If a file is missing, unreadable or contradictory, report it before proceeding. Never silently skip documentation.

### 2. Objective

Establish the complete development foundation for UniPilot AI.

Use the documented stack:
- React
- Node.js
- Express
- MongoDB
- Mongoose, if specified
- JavaScript
- npm

Use LangChain.js and LangGraph.js only in the later AI infrastructure phase. Do not introduce Python/FastAPI microservices unless the project documentation explicitly permits them.

### 3. Frontend foundation

- Initialize the React application using the documented frontend tooling.
- Create the frontend directory structure from `prompts/FOLDER_STRUCTURE.md`.
- Create a clean application entry point.
- Configure routing infrastructure if required by the architecture.
- Configure a reusable API client foundation.
- Add environment-based backend API URL configuration.
- Add basic error-boundary and application-level error handling if specified.
- Do not build the final dashboard or agent screens.

### 4. Backend foundation

- Initialize the Node.js and Express application.
- Separate application creation from server startup.
- Implement centralized configuration management.
- Configure environment variable loading and validation.
- Configure JSON request parsing.
- Configure explicit CORS origins.
- Add safe request logging with secret redaction.
- Add centralized 404 and error-handling middleware.
- Implement the documented health-check endpoint.
- Implement the MongoDB/Mongoose connection module.
- Support graceful shutdown and database disconnection.
- Do not create user or application-specific schemas in this phase.

### 5. Project quality

- Follow the exact responsibilities and naming conventions in `prompts/FOLDER_STRUCTURE.md`.
- Avoid oversized files and duplicated code.
- Use compatible dependency versions.
- Add appropriate development scripts.
- Preserve package lockfiles.
- Keep frontend and backend independently runnable.
- Do not add unnecessary packages.

### 6. Security

Follow `prompts/SECURITY.md`:
- No hardcoded secrets.
- No real API keys.
- No developer-owned shared LLM API key.
- No secrets in frontend code.
- `.env` must be ignored by Git.
- `.env.example` must contain placeholders only.
- Do not log credentials.

### 7. Out-of-scope work

Do not implement authentication, user models, BYOK, AI workflows, either AI agent, media uploads, study plans, assessments, dashboard functionality or deployment.

### 8. Tests and verification

Run actual checks for:
- Dependency installation.
- Frontend startup.
- Backend startup.
- Health endpoint.
- Environment configuration validation.
- MongoDB connection behavior where available.
- Error-handling behavior.
- Git ignore configuration.

Report checks that could not be performed. Never claim a test passed unless it was actually run.

### 9. Documentation updates

Update:
- `prompts/PROGRESS.md`
- `prompts/CHANGELOG.md`

Record only verified implementation. Mark this batch complete only if its acceptance checks pass.

### 10. Final report and stop

Report created files, dependencies, commands, endpoints, tests, results, errors and remaining issues.

STOP after this phase. Do not start Phase 2 or any other batch. Wait for my explicit `PROCEED` instruction.