# UNIPILOT AI — PHASE 1: COMPLETE BACKEND ARCHITECTURE & INTEGRATION AUDIT

## 1. Project Context

We are developing UniPilot AI, a MERN-based academic AI platform.

Our immediate goal is to make the existing website function as a real AI application.

The platform must eventually support two primary capabilities:

1. Normal AI conversations: Users can ask questions and receive actual AI-generated answers.
2. AI image generation: Users can request images through chat, and UniPilot AI will use Google Flow through Python Playwright browser automation to generate and display the images.

Google Flow must be connected through the Settings page.

Each UniPilot user must be able to connect their own Google account, maintain an isolated authenticated browser session, and reuse that session in future visits.

We will implement this project in five separate phases. You are currently assigned ONLY Phase 1.

---

## 2. STRICT EXECUTION RULES

This phase is an architecture audit only.

DO NOT:

- Modify existing application code.
- Create or modify database schemas.
- Install new npm or Python dependencies.
- Change existing API endpoints.
- Modify authentication logic.
- Modify frontend components.
- Create mock functionality.
- Start implementing Google Flow automation.
- Replace existing AI providers.
- Delete or rename existing files.

You may create ONE documentation file:

CORE_AI_BACKEND_AUDIT.md

All findings must be based on actual repository inspection.

Never assume that a feature exists just because its name appears in documentation.

Distinguish clearly between:
- Implemented and verified.
- Partially implemented.
- Documented but not implemented.
- Not implemented.
- Unable to verify.

For every important finding, provide the relevant file path, function, component, route, model or configuration reference.

Do not invent file paths or implementation details.

---

## 3. AUDIT A — COMPLETE PROJECT STRUCTURE

Inspect the complete repository.

Identify:

- Frontend framework and version.
- Backend framework and version.
- Database and connection configuration.
- Authentication implementation.
- Existing folder structure.
- Existing API routing architecture.
- Existing service layer.
- Existing AI-related dependencies.
- Existing environment configuration.
- Existing testing infrastructure.

Read the existing project documentation, especially:

- PROJECT.md
- REQUIREMENTS.md
- ARCHITECTURE.md
- TECH_STACK.md
- API_DOCUMENTATION.md
- SECURITY.md
- DATABASE_SCHEMA.md
- AI_AGENT_DESIGN.md
- IMPLEMENTATION_RULES.md
- TEST_PLAN.md
- PROGRESS.md

Read whichever files actually exist.

Identify conflicts between documentation and the current codebase.

---

## 4. AUDIT B — EXISTING AI CHAT FUNCTIONALITY

Inspect the existing AI chat implementation.

Find:

1. Chat frontend component.
2. Chat API endpoints.
3. Backend controllers.
4. AI service implementation.
5. Provider integration.
6. Model selection mechanism.
7. Message and conversation database models.
8. Conversation history implementation.
9. Context management.
10. Streaming response support, if implemented.
11. Error handling.
12. Authentication and user ownership checks.

Answer these questions:

- Can a user currently send a question?
- Does the backend actually call an AI provider?
- Does it return a real AI response?
- Which providers are supported?
- Which models are supported?
- Is BYOK already implemented?
- Are API keys securely encrypted?
- Can different users configure their own providers?
- Is conversation history persisted?
- Can previous messages be used as context?
- Are there any mock responses or incomplete implementations?

For every answer, provide code evidence.

---

## 5. AUDIT C — API KEY AND PROVIDER MANAGEMENT

Inspect the existing Settings page and backend implementation.

Identify:

- Provider configuration UI.
- API key input and validation.
- API connection testing.
- Model discovery.
- Key encryption and decryption.
- Key storage location.
- Key rotation or replacement.
- Connection status handling.
- Provider-specific error handling.

Determine what can be reused for the future AI chat implementation.

Do not introduce shared developer API keys.

The final application must respect the user's own configured provider credentials.

---

## 6. AUDIT D — GOOGLE FLOW INTEGRATION FEASIBILITY

Inspect the project for existing Google Flow integration.

Check:

- Existing Google Flow UI or settings.
- Existing image-generation service.
- Existing image-generation API routes.
- Existing prompt-enhancement services.
- Existing Python integration.
- Existing Playwright dependencies.
- Existing browser automation infrastructure.
- Existing job queues or background workers.
- Existing image storage and retrieval mechanisms.

Determine what already exists and what is missing.

### Proposed Google Flow workflow

The intended workflow is:

1. User opens Settings.
2. User selects Google Flow.
3. User clicks Connect.
4. A Playwright-controlled browser opens.
5. The official Google Flow website loads.
6. Available login options are identified and summarized to the user.
7. User selects the desired Google login option.
8. User completes authentication directly on Google's official login page.
9. CAPTCHA, OTP and 2FA are handled manually by the user.
10. Successful authentication is detected.
11. The authenticated browser session is securely persisted.
12. The session is associated with the correct UniPilot user.

Investigate whether this workflow is technically feasible with the current architecture.

Important constraints:

- Never collect Google passwords through UniPilot chat.
- Never store Google passwords in MongoDB.
- Never bypass Google's authentication or security controls.
- Never expose browser cookies to the frontend.
- Do not assume Google Flow provides a public image-generation API.
- Verify the actual browser automation capabilities and identify limitations.

Do not attempt an actual Google login during this audit.

---

## 7. AUDIT E — MULTI-USER SESSION ARCHITECTURE

Study how the existing application identifies and isolates users.

Evaluate the proposed architecture:

UniPilot User A → Google Flow Session A

UniPilot User B → Google Flow Session B

UniPilot User C → Google Flow Session C

The intended behaviour:

- Each user gets a separate browser context or isolated browser profile.
- Each user's session is stored securely.
- User A cannot access User B's Google session.
- UniPilot logout does not automatically delete the saved Google Flow session.
- Returning users can reuse their own valid sessions.
- Expired sessions require reauthentication.
- Disconnect removes the integration session and associated local browser state.

Explain how this can be implemented safely with the current Node.js backend, Python worker and MongoDB architecture.

Identify concurrency, storage, session-locking and cleanup considerations.

Do not create any session-management implementation in this phase.

---

## 8. AUDIT F — IMAGE GENERATION WORKFLOW

Evaluate the proposed image-generation pipeline:

User Chat
→ Image Intent Detection
→ AI Prompt Enhancement
→ Google Flow Session Check
→ Playwright Automation
→ Google Flow Image Generation
→ Image Retrieval
→ Backend Storage
→ Chat Display
→ Generation History

Inspect existing code to determine:

- Whether image intent detection exists.
- Whether prompt enhancement exists.
- Whether image-generation jobs are supported.
- Whether generation status can be tracked.
- Whether images can be retrieved and stored.
- Whether images can be displayed in chat.
- Whether generation history is persisted.

Identify all missing components.

Do not implement any part of this workflow yet.

---

## 9. AUDIT G — SECURITY AND RELIABILITY

Inspect:

- Authentication and authorization.
- User-level resource ownership.
- API key encryption.
- Environment secrets.
- Session storage.
- Browser profile storage.
- File upload validation.
- Image retrieval and storage.
- API rate limits.
- Background job handling.
- Error logging.
- Sensitive information exposure.
- Git ignore configuration.

Identify security risks and recommended protections.

Never recommend plaintext storage of passwords, API keys or browser session cookies.

---

## 10. AUDIT H — REQUIRED ARCHITECTURE DESIGN

Based on actual repository findings, propose the architecture for the next four phases.

The proposed architecture must reuse existing services wherever possible.

Cover:

### Phase 2 — AI Chat Backend
- Real AI provider calls.
- Provider/model selection.
- User BYOK integration.
- Conversation history.
- Context management.
- Streaming if supported.
- Error handling.

### Phase 3 — Google Flow Settings and Authentication
- Settings integration.
- Connect and Disconnect.
- Playwright browser launch.
- Manual Google authentication.
- Session persistence.
- User-specific isolation.

### Phase 4 — Google Flow Image Generation
- Image intent detection.
- Prompt enhancement.
- Browser automation.
- Generation monitoring.
- Image retrieval.
- Chat display.

### Phase 5 — Integration and Testing
- Multi-user testing.
- Security validation.
- Session persistence testing.
- Actual image generation.
- End-to-end testing.

For every phase, list:
- Existing reusable components.
- New components required.
- Existing files that may need modification.
- New files that may need creation.
- Dependencies.
- API endpoints.
- Database changes, if necessary.
- Risks and limitations.

Do not invent a fixed architecture before inspecting the existing code.

---

## 11. FINAL DELIVERABLE

Create:

CORE_AI_BACKEND_AUDIT.md

It must contain:

1. Executive summary.
2. Actual project architecture.
3. Existing AI chat implementation status.
4. API key and provider integration status.
5. Google Flow integration status.
6. Playwright feasibility analysis.
7. Multi-user session architecture.
8. Image-generation pipeline analysis.
9. Security findings.
10. Missing functionality.
11. Existing components to reuse.
12. Four-phase implementation roadmap.
13. Risks and technical limitations.
14. Recommended implementation order.

Use these status labels:

- IMPLEMENTED
- PARTIALLY IMPLEMENTED
- NOT IMPLEMENTED
- DOCUMENTED ONLY
- UNVERIFIED

Include relevant file paths and code references.

---

## 12. COMPLETION CONDITIONS

Phase 1 is complete only when:

- The repository has been inspected.
- Existing AI chat has been verified.
- Existing BYOK implementation has been inspected.
- Google Flow feasibility has been evaluated.
- Multi-user session architecture has been designed.
- Security risks have been documented.
- Future implementation phases have been planned.
- CORE_AI_BACKEND_AUDIT.md has been created.

At the end, provide a concise summary of findings and the exact path to the report.

STOP AFTER PHASE 1.

Do not implement Phase 2 or any subsequent phase.

Wait for approval before proceeding.