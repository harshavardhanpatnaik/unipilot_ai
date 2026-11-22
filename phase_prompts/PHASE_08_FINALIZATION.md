# PHASE 08 – IMAGE GENERATION, INTEGRATION, QA AND DEPLOYMENT
## Roadmap mapping: Phase 11 + Phase 12 + Phase 13

Act as a senior full-stack architect, AI integration engineer, QA engineer and deployment engineer.

This is the final implementation batch for UniPilot AI.

### 1. Mandatory documentation reading

Before implementation, read the complete actual contents of all 21 Markdown files inside `prompts/`:

`PROJECT.md`, `REQUIREMENTS.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `DESIGN_SYSTEM.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DATABASE_SCHEMA.md`, `AI_AGENT_DESIGN.md`, `FOLDER_STRUCTURE.md`, `DEVELOPMENT_ROADMAP.md`, `IMPLEMENTATION_RULES.md`, `AGENT_WORKFLOW.md`, `PHASE_EXECUTION_TEMPLATE.md`, `ERROR_HANDLING.md`, `ENVIRONMENT_SETUP.md`, `TEST_PLAN.md`, `PROGRESS.md`, `CHANGELOG.md`, `README.md`.

Also inspect:
- `.env.example`
- `.gitignore`
- All existing source code.
- All previous phase implementation prompts.
- `phase_prompts/PHASE_08_FINALIZATION.md`

Read the contents of every file. Do not simply check filenames. Verify that Phases 1–7 have been completed and tested. If they have unresolved blockers, report them before proceeding.

### 2. Objective

Complete the remaining documented functionality, integrate the entire application, perform comprehensive quality assurance and prepare deployment documentation.

This phase maps to roadmap Phases 11, 12 and 13. Keep these three workstreams separately identifiable in your implementation report.

## PART A – OPTIONAL IMAGE GENERATION

### 3. Shared image-generation capability

Implement a reusable image-generation service only where supported by the documented architecture.

Requirements:
- Provide a common image-generation interface.
- Prefer the documented Google image-generation integration where technically supported.
- Consider ChatGPT image generation only if an authorized and technically available integration exists.
- Do not assume browser-based ChatGPT image generation is automatically available as a backend API.
- Keep image generation optional and independent of core AI text workflows.
- Do not block Exam Rescue or Lecture-to-Learning if image generation is unavailable.

### 4. Agent integration

Where useful:
- Allow Lecture-to-Learning to generate educational illustrations or diagrams.
- Allow Exam Rescue to generate visual learning aids where justified.

Use source-grounded prompts and validate output.

Mermaid/SVG diagrams can be used for technical diagrams where appropriate.

### 5. Image security and limitations

- Enforce user ownership.
- Validate generated output.
- Apply storage limits.
- Handle provider errors.
- Do not claim unlimited generation.
- Do not bypass provider restrictions, login requirements, CAPTCHAs or rate limits.
- Never use shared developer-owned API credentials.
- Respect the user's configured provider and the documented BYOK policy. If image generation requires a separate provider credential, document that requirement clearly.

## PART B – INTEGRATION AND QUALITY ASSURANCE

### 6. End-to-end integration

Verify and integrate the complete application:

**Authentication**
- Registration.
- Login.
- Logout.
- Protected routes.
- User ownership.

**BYOK**
- Provider configuration.
- Model selection.
- Secure encryption.
- User-specific key resolution.
- Missing/invalid configuration handling.

**Exam Rescue**
- Subject creation.
- Material upload.
- Analysis.
- Topic importance and frequency.
- Study timetable.
- Practice tests.
- Evaluation.
- Weak-topic tracking.

**Lecture-to-Learning**
- Multiple uploads.
- Audio/video/document processing.
- Source extraction.
- Smart Notes.
- Summaries.
- Flashcards.
- MCQs.
- Viva.
- Diagrams.
- Knowledge evaluation.
- Revision recommendations.

**Shared infrastructure**
- LangChain.js.
- LangGraph.js.
- Error handling.
- Persistence.
- User isolation.
- File storage.

Do not replace missing functionality with static demo data.

### 7. API integration audit

- Check all frontend API calls.
- Check backend routes and response structures.
- Identify missing endpoints.
- Identify duplicated logic.
- Verify request validation.
- Verify authentication and ownership checks.
- Verify error handling.
- Remove unused or obsolete code only after confirming it is not required.

Update API documentation where implementation has verified differences.

### 8. Comprehensive testing

Run the relevant tests described in `prompts/TEST_PLAN.md`.

Include:

- Unit tests.
- Integration tests.
- API tests.
- Authentication and authorization tests.
- BYOK security tests.
- Cross-user isolation tests.
- AI workflow tests.
- File-processing tests.
- Frontend component tests.
- End-to-end user workflow tests where configured.
- Build and dependency checks.

Test both AI agents using actual supported provider integrations when credentials and environment are available.

Never expose secrets in test reports.

Clearly distinguish:
- Passed.
- Failed.
- Blocked.
- Not tested.

Do not fabricate test results.

### 9. Security audit

Review:
- Authentication.
- Authorization.
- BYOK encryption.
- Secret handling.
- File upload validation.
- File access controls.
- User data isolation.
- API rate limiting.
- CORS.
- Input validation.
- Prompt injection protections.
- Error and log redaction.
- Dependency vulnerabilities.

Fix verified security issues within scope. Report anything requiring owner decisions or external infrastructure.

## PART C – DEPLOYMENT PREPARATION

### 10. Deployment readiness

Prepare deployment configuration according to the documented architecture.

Include:
- Production build scripts.
- Production environment-variable documentation.
- Backend deployment instructions.
- Frontend deployment instructions.
- MongoDB connection requirements.
- CORS configuration.
- Secure cookie settings.
- HTTPS requirements.
- File-storage configuration.
- Logging and monitoring recommendations.
- Health/readiness checks.
- Backup and recovery considerations.

Use the deployment platform only if the project documentation specifies one. Otherwise, provide platform-neutral preparation.

### 11. Environment and secrets

- Keep all secrets outside source code.
- Keep `.env` ignored.
- Update `.env.example` with documented placeholder variables.
- Never add actual credentials.
- Never use a shared developer LLM key.
- Document how each student configures their own BYOK credentials.
- Do not expose secrets in frontend build variables.

### 12. Documentation

Update:
- `prompts/PROGRESS.md`
- `prompts/CHANGELOG.md`
- `prompts/README.md`
- `.env.example` if required.
- Deployment instructions and API/security documentation where necessary.

Ensure README instructions match the actual implementation.

Do not claim deployment has happened unless it has actually been deployed and verified.

### 13. Final acceptance review

Compare the implementation against:
- `prompts/PROJECT.md`
- `prompts/REQUIREMENTS.md`
- `prompts/DEVELOPMENT_ROADMAP.md`
- `prompts/TEST_PLAN.md`

Create a final completion report containing:
1. Implemented features.
2. Features not implemented.
3. Tests passed.
4. Tests failed.
5. Tests blocked or not performed.
6. Security issues and resolutions.
7. Deployment readiness.
8. Required external credentials and services.
9. Remaining technical limitations.
10. Accurate overall project status.

Only mark the project complete if the documented acceptance criteria have genuinely passed. Otherwise report the remaining work honestly.

### 14. Strict final instruction

Do not invent functionality, test results, integrations or deployment success.

Do not delete project documentation.

Do not change the core MERN architecture or BYOK policy without approval.

STOP after this final batch. Wait for my review and explicit approval before making further changes.