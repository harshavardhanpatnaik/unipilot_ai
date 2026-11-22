# UniPilot AI — Core AI Backend & Architecture Audit

> **Document:** `CORE_AI_BACKEND_AUDIT.md`  
> **Phase:** Phase 1 — Complete Backend Architecture & Integration Audit  
> **Repository:** `c:\Users\vardhan\OneDrive\Documents\1_UniPilot AI`  
> **Date:** 2026-11-15  
> **Author:** UniPilot AI System Architect  
> **Status:** PHASE 2 COMPLETE — AI CHAT IMPROVEMENT & INTENT ROUTING VERIFIED (191/191 TESTS PASSING)

---

## 1. Executive Summary

This architecture audit provides an exhaustive, evidence-grounded evaluation of the current UniPilot AI codebase. The immediate goal is to understand the exact state of AI text chat and AI image generation via Google Flow, evaluate the feasibility of Python Playwright browser automation, design a secure multi-user session architecture, and plan Phases 2 through 5.

### Key Audit Findings

1. **AI Chat is Real and Functional (BYOK-Driven):**
   - The platform possesses a fully operational, authentic AI conversation workspace located at `/user-interaction` (`frontend/src/pages/UserInteractionPage.jsx`) backed by `backend/src/services/conversation.service.js`.
   - Conversational inference is **not mocked**: it dynamically decrypts the authenticated student's own Bring-Your-Own-Key (BYOK) credential (AES-256-GCM) and invokes the configured model across 5 real providers (Google Gemini, Groq, OpenRouter, OpenAI, and Anthropic).
   - Conversational history is persisted in MongoDB (`Conversation` model), with the last 8 messages injected into the LLM context window alongside grounded academic context from course documents.
   - **Limitation:** Chat responses are delivered via synchronous request-response JSON. Streaming (Server-Sent Events or WebSockets) is **NOT IMPLEMENTED**. Assistant messages in history are constructed as `SystemMessage` rather than `AIMessage`.

2. **Google Flow Integration is Currently Stubbed / Fallback-Only:**
   - There is **no existing Google Flow UI or connection management** in `frontend/src/pages/SettingsPage.jsx`.
   - The current backend service (`backend/src/services/image/browserAutomation.service.js`) attempts a dynamic `import('playwright')` in Node.js. However, `playwright` is **not installed** in `backend/package.json`.
   - When Playwright import fails, the service falls back to a hardcoded SVG placeholder indicating a 2FA challenge. When approved, it falls back to either OpenAI DALL-E 3 or a Mermaid technical diagram.
   - Even in the conceptual code path for Playwright, it navigates to a hypothetical URL (`https://flow.google/tools/image`) and assigns an Unsplash stock photo (`https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe...`). It does not persist browser cookies or maintain persistent profiles.
   - There is **zero Python integration** in the repository today (0 `.py` files exist). The host system has Python 3.11.9 available via `py.exe`, but `playwright` is not installed in either the Node.js or Python environments.

3. **Multi-User Isolation Architecture is Strong in MERN, Missing in Browser Sessions:**
   - Database and API isolation for users is fully implemented and verified via `authenticate` middleware, `tokenVersion` revocation in HTTP-only cookies, and ownership guards (`req.user._id`).
   - For browser automation, no persistent user session storage exists. To support isolated Google Flow sessions, a dedicated session storage mechanism (e.g. per-user encrypted `userDataDir` / `storage_state.json`) with concurrency locking is required.

---

## 2. Actual Project Architecture

### 2.1 Technology Stack & Versions

| Layer | Technology | Version | Location / Config |
| :--- | :--- | :--- | :--- |
| **Backend Runtime** | Node.js (ESM) | `>=18.0.0` | `backend/package.json` (`"type": "module"`) |
| **Backend Framework** | Express | `4.21.2` | `backend/src/server.js`, `backend/src/app.js` |
| **Database & ODM** | MongoDB / Mongoose | `8.9.5` | `backend/src/config/database.js` |
| **AI Orchestration** | LangChain Core / LangGraph | `@langchain/core ^1.3.5`, `@langchain/langgraph ^1.7.1` | `backend/src/ai/graph/` |
| **Security & Auth** | JSON Web Tokens & bcryptjs | `jsonwebtoken ^9.0.3`, `bcryptjs ^3.0.3` | `backend/src/middleware/auth.middleware.js` |
| **Frontend Framework** | React | `18.3.1` | `frontend/package.json` |
| **Frontend Build Tool** | Vite | `6.0.7` | `frontend/vite.config.js` |
| **Frontend Styling** | Tailwind CSS | `3.4.17` | `frontend/tailwind.config.js`, `frontend/src/styles/index.css` |
| **Icons & UI** | Lucide React | `0.469.0` | `frontend/src/components/ui/` |
| **HTTP Client** | Axios | `1.7.9` | `frontend/src/services/api.js` |
| **Testing Engine** | Node Native Test Runner | Node 18+ | `backend/tests/`, `frontend/tests/` |
| **In-Memory DB** | MongoMemoryServer | `11.3.0` | `backend/tests/setup.js` |

### 2.2 Repository Directory Structure

```
c:\Users\vardhan\OneDrive\Documents\1_UniPilot AI\
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── PROGRESS.md
├── package.json
├── ai_core_logic/
│   └── phase1.md
├── prompts/
│   ├── PROJECT.md, REQUIREMENTS.md, ARCHITECTURE.md, TECH_STACK.md, ...
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── app.js, server.js
│   │   ├── config/ (database.js, env.js)
│   │   ├── constants/ (llmProviders.js)
│   │   ├── controllers/ (auth, conversation, imageJob, llm, learningSession, examRescue, ...)
│   │   ├── middleware/ (auth, error, logging, ownership, upload)
│   │   ├── models/ (user, llmConfiguration, conversation, imageJob, learningSession, ...)
│   │   ├── routes/ (index.js, conversation, imageJob, llm, auth, ...)
│   │   ├── services/ (conversation, llm, image/browserAutomation, media, ...)
│   │   │   └── llm/adapters/ (BaseAdapter, Gemini, Groq, OpenRouter, OpenAI, Anthropic)
│   │   ├── utils/ (encryption, logger, AppError, response, token)
│   │   └── ai/
│   │       ├── graph/ (baseWorkflow, examRescueWorkflow, lectureLearningWorkflow, executionTracker)
│   │       ├── llm/ (byokChatModel.js, llmFactory.js)
│   │       ├── image/ (imageService.js)
│   │       ├── parsers/ (structuredParser.js)
│   │       ├── prompts/ (promptManager.js, promptTemplates.js)
│   │       └── utils/ (aiErrorHandler, contextManager, sourceAttribution)
│   └── tests/ (11 test suites, 145 automated tests)
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── src/
    │   ├── App.jsx, main.jsx
    │   ├── components/ (ui/, MermaidViewer.jsx)
    │   ├── context/ (AuthContext.jsx)
    │   ├── layouts/ (DashboardLayout.jsx, Sidebar.jsx, RootLayout.jsx)
    │   ├── pages/ (DashboardPage, UserInteractionPage, LectureToLearningPage, ExamRescuePage, SettingsPage, ...)
    │   ├── routes/ (AppRoutes.jsx)
    │   ├── services/ (api.js, auth, conversation, llm, lectureLearning, examRescue, ...)
    │   └── styles/ (index.css, design-tokens.css, motion.css)
    └── tests/ (5 test suites, 32 automated tests)
```

---

## 3. Existing AI Chat Implementation Status

| Feature / Question | Code Evidence / Path | Status | Finding Details |
| :--- | :--- | :--- | :--- |
| **1. Chat Frontend Component** | `frontend/src/pages/UserInteractionPage.jsx` | **IMPLEMENTED** | Full-featured academic chat workspace (897 lines): thread list, new chat, rename, delete, clear, context selector (General, Subject, Session), citations viewer, feedback thumbs, and image job card. |
| **2. Chat API Endpoints** | `backend/src/routes/conversation.routes.js` | **IMPLEMENTED** | Mounted at `/api/v1/conversations`. Supports `POST /`, `GET /`, `GET /:id`, `PATCH /:id/rename`, `DELETE /:id`, `DELETE /:id/messages`, `POST /:id/messages`, and `PATCH /:id/messages/:messageId/feedback`. |
| **3. Backend Controllers** | `backend/src/controllers/conversation.controller.js` | **IMPLEMENTED** | Handles HTTP requests, invokes `conversationService`, returns standard JSON `{ success, message, data }`. |
| **4. AI Service Implementation** | `backend/src/services/conversation.service.js` | **IMPLEMENTED** | Manages thread persistence, context retrieval, message history, image intent regex, BYOK model invocation, and citation assignment. |
| **5. Provider Integration** | `backend/src/ai/llm/byokChatModel.js` | **IMPLEMENTED** | Custom LangChain runnable implementing direct native `fetch` calls to Google Gemini, Groq Cloud, OpenRouter, OpenAI, and Anthropic with timeout and retry logic. |
| **6. Model Selection Mechanism** | `backend/src/ai/llm/llmFactory.js` | **IMPLEMENTED** | Resolves the authenticated student's decrypted credentials via `resolveUserDecryptedKey(userId)` in `backend/src/services/llm.service.js`. Model is driven by user's active BYOK config. |
| **7. Conversation Data Models** | `backend/src/models/conversation.model.js` | **IMPLEMENTED** | Mongoose schema with `userId`, `title`, `contextType`, `contextId`, and embedded `messages` array (`role`, `content`, `citations`, `imageJobId`, `imageUrl`, `feedback`). Indexed by `{ userId: 1, updatedAt: -1 }`. |
| **8. Conversation History** | `backend/src/services/conversation.service.js#L285-L305` | **IMPLEMENTED** | Injects last 8 messages (`slice(-8, -1)`). Constructs authentic `AIMessage` for assistant turns and `HumanMessage` for student turns from `@langchain/core/messages`. (Resolved in Phase 2). |
| **9. Context Management** | `backend/src/ai/utils/contextManager.js` & `backend/src/ai/utils/sourceAttribution.js` | **IMPLEMENTED** | Estimates tokens, safe paragraph truncation, multi-document grounding header formatting, and source citation extraction. |
| **10. Streaming Response Support** | `backend/src/services/conversation.service.js#L219` | **NOT IMPLEMENTED** | Executes blocking `await model.invoke(historyMessages)`. Returns full response at once. No SSE (`text/event-stream`) or WebSocket support. |
| **11. Error Handling** | `backend/src/ai/utils/aiErrorHandler.js` | **IMPLEMENTED** | Normalizes 401 (auth failure), 429 (rate limits), 504 (timeout), `CONFIGURATION_REQUIRED`, and output parse errors without leaking secrets or API keys. |
| **12. Ownership & Tenant Isolation** | `backend/src/middleware/auth.middleware.js` | **IMPLEMENTED** | All queries enforce `{ _id: conversationId, userId: req.user._id }`. Verified by automated test: User B cannot access User A's conversations. |

### Answers to Specific Audit Questions:

- **Can a user currently send a question?**  
  **YES (IMPLEMENTED)**. User can type in `UserInteractionPage.jsx` and click send or press Enter (`handleSendMessage` -> `POST /api/v1/conversations/:id/messages`).
- **Does the backend actually call an AI provider?**  
  **YES (IMPLEMENTED)**. `conversation.service.js` calls `model.invoke(historyMessages)`, which calls `byokChatModel.js`, which executes an authentic HTTPS fetch to the provider API.
- **Does it return a real AI response?**  
  **YES (IMPLEMENTED)**. Returns real text from the LLM, appends to `conversation.messages`, and saves to MongoDB.
- **Which providers are supported?**  
  **5 Providers**: Google Gemini, Groq, OpenRouter, OpenAI, Anthropic (`backend/src/constants/llmProviders.js`).
- **Which models are supported?**  
  **13 Models**: `gemini-1.5-flash`, `gemini-1.5-pro`, `gemini-2.0-flash-exp`, `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `mixtral-8x7b-32768`, `google/gemini-flash-1.5`, `meta-llama/llama-3.3-70b-instruct`, `anthropic/claude-3.5-sonnet`, `gpt-4o-mini`, `gpt-4o`, `claude-3-5-sonnet-20241022`, `claude-3-5-haiku-20241022`.
- **Is BYOK already implemented?**  
  **YES (IMPLEMENTED)**. Every user configures their own key in Settings. There are zero shared developer keys and no silent fallbacks.
- **Are API keys securely encrypted?**  
  **YES (IMPLEMENTED)**. Encrypted at rest using AES-256-GCM (`backend/src/utils/encryption.js`) with 12-byte random IVs and GCM authentication tags. Decrypted only in memory at inference time.
- **Can different users configure their own providers?**  
  **YES (IMPLEMENTED)**. `LLMConfiguration` documents are indexed `{ userId: 1, providerId: 1 }`.
- **Is conversation history persisted?**  
  **YES (IMPLEMENTED)** in MongoDB `Conversation` collection.
- **Can previous messages be used as context?**  
  **YES (IMPLEMENTED)**. The last 8 messages are sent to the LLM on each subsequent turn.
- **Are there any mock responses or incomplete implementations?**  
  - For text chat: **No mocks**. If the user has a valid BYOK key, it performs authentic inference. If no key is configured, it cleanly returns `CONFIGURATION_REQUIRED`.
  - For image generation: **Intelligent Intent Routing & Prompt Enhancement Implemented**. Multi-tier intent detection accurately routes queries to `NORMAL_CHAT`, `IMAGE_GENERATION`, or `IMAGE_EDITING_OR_FOLLOW_UP`. Visual prompts are enhanced via the student's BYOK LLM and saved with `status: 'preparing'`. No fake URLs, mock images, or silent fallbacks to DALL-E/Mermaid exist. Actual browser automation execution occurs in Phase 4.

---

## 4. API Key and Provider Management Status

| Component | Code Reference | Status | Details |
| :--- | :--- | :--- | :--- |
| **Provider Configuration UI** | `frontend/src/pages/SettingsPage.jsx#L41-L150` | **IMPLEMENTED** | Tab "AI Model Keys (BYOK)" allows selecting provider, selecting model, entering API key, testing connection, saving, and deleting. |
| **Key Validation** | `backend/src/services/llm.service.js#L55-L68` | **IMPLEMENTED** | Validates provider in registry, model in provider list, minimum key length (8 characters). |
| **Connection Testing** | `backend/src/services/llm/adapters/*.js` | **IMPLEMENTED** | Each provider adapter implements `testConnection(apiKey, modelId)` executing a lightweight ping (`max_tokens: 5`). |
| **Model Discovery** | `backend/src/constants/llmProviders.js` | **IMPLEMENTED** | Registry defines models, context window limits, documentation links, and badges. |
| **Key Encryption & Decryption** | `backend/src/utils/encryption.js` | **IMPLEMENTED** | `encryptApiKey` and `decryptApiKey` using Node.js `crypto` with `aes-256-gcm`. |
| **Key Storage** | `backend/src/models/llmConfiguration.model.js` | **IMPLEMENTED** | Stores `encryptedApiKey`, `encryptionMetadata.iv`, `encryptionMetadata.authTag`. Secret is excluded in `toSafeJSON()`. |
| **Key Masking** | `backend/src/utils/encryption.js#L100` | **IMPLEMENTED** | Returns `keyHint` (e.g. `••••••••4f2b`) to frontend. Plaintext is never returned after save. |
| **Active Key Selection** | `backend/src/services/llm.service.js#L138` | **IMPLEMENTED** | Students can have multiple saved provider configs and toggle which one is active. |

> **Reusability Verdict:** The entire BYOK key management system is production-grade and 100% reusable for all AI text chat. It must not be replaced.

---

## 5. Google Flow Integration Status

| Component | Code Reference | Status | Audit Findings |
| :--- | :--- | :--- | :--- |
| **Google Flow Settings UI** | `frontend/src/pages/SettingsPage.jsx` | **NOT IMPLEMENTED** | Settings page has tabs for `Student Profile`, `AI Model Keys (BYOK)`, and `Security & Session`. No Google Flow connection tab or controls exist. |
| **Image Generation Routes** | `backend/src/routes/imageJob.routes.js` | **IMPLEMENTED** | Endpoints exist: `POST /api/v1/image-jobs`, `GET /:id`, `POST /:id/approve`, `POST /:id/cancel`. Mounted in `backend/src/routes/index.js`. |
| **Image Job Data Model** | `backend/src/models/imageJob.model.js` | **IMPLEMENTED** | Mongoose schema with `userId`, `conversationId`, `prompt`, `status`, `provider`, `screenshotData`, `verificationMessage`, `imageUrl`, `imageFormat`. |
| **Browser Automation Service** | `backend/src/services/image/browserAutomation.service.js` | **PARTIALLY IMPLEMENTED (STUBBED)** | Dynamically checks `import('playwright')`. Because Playwright is not installed, it returns a static SVG graphic and sets status to `waiting_approval`. |
| **Google Flow Browser Automation** | `backend/src/services/image/browserAutomation.service.js#L191-L262` | **NOT IMPLEMENTED (PLACEHOLDER)** | In `executePlaywrightFlow`: points to `https://flow.google/tools/image` (unverified URL), sets static Unsplash image URL, and immediately destroys browser in `finally`. Does not handle login or sessions. |
| **Python Integration** | Workspace search | **NOT IMPLEMENTED** | Exactly 0 `.py` files exist in the repository. No Python subproject, no virtual environment, no IPC bridge. |
| **Playwright Dependencies** | `backend/package.json` | **NOT IMPLEMENTED** | `playwright` is not in `dependencies` or `devDependencies`. |
| **Image Intent Detection** | `backend/src/services/image/imageIntent.service.js` | **IMPLEMENTED** | Multi-tier detection: Fast-path negative filter for 0-latency chat, BYOK LLM structured classification for nuanced queries, and conversation history context check for follow-ups/edits. |
| **Prompt Enhancement Service** | `backend/src/services/image/promptEnhancer.service.js` | **IMPLEMENTED** | Prompts are expanded using the student's BYOK LLM via `IMAGE_ENHANCEMENT_PROMPT` to add cinematic lighting, composition, style, camera angle, and surface textures, validated by `validateEnhancedPrompt`. |
| **Image File Storage** | `backend/src/services/image/` | **NOT IMPLEMENTED** | Does not download or save generated images to disk; relies on remote URL string. |

---

## 6. Playwright & Google Flow Feasibility Analysis

### 6.1 Feasibility Assessment of Proposed 12-Step Workflow

| Workflow Step | Technical Feasibility | Complexity | Critical Blockers & Considerations |
| :--- | :--- | :--- | :--- |
| **1. User opens Settings** | **FEASIBLE** | Low | Add a 4th tab "Google Flow" in `SettingsPage.jsx`. |
| **2. User selects Google Flow** | **FEASIBLE** | Low | Standard React state management and UI card. |
| **3. User clicks Connect** | **FEASIBLE** | Medium | Triggers backend API endpoint `POST /api/v1/google-flow/connect`. |
| **4. Playwright browser opens** | **FEASIBLE with Caveats** | High | Must run in **headed mode** on local/desktop setups so the user can interact. Headless mode triggers Google bot detection and cannot accept user typing for 2FA. |
| **5. Google Flow website loads** | **FEASIBLE** | Medium | The target tool is Google's creative generation tools (e.g. Google Labs ImageFX / Flow). Must use correct production URL. |
| **6. Login options identified** | **FEASIBLE** | Medium | Playwright waits for Google sign-in redirect or "Sign in with Google" button. |
| **7. User selects login option** | **FEASIBLE** | Low | Performed directly by the user in the opened browser window. |
| **8. User completes authentication** | **FEASIBLE** | Low | User types email/password directly into Google's official page. UniPilot never intercepts or sees keystrokes. |
| **9. CAPTCHA, OTP & 2FA handled** | **FEASIBLE** | Low | Handled entirely by the human user in the opened browser window. |
| **10. Successful login detected** | **FEASIBLE** | Medium | Playwright polls URL or DOM selector for target application post-login state (e.g. user avatar, generation prompt input). |
| **11. Session securely persisted** | **FEASIBLE** | High | Playwright's `context.storageState({ path })` dumps cookies and localStorage to an isolated file or encrypted string. |
| **12. Session bound to UniPilot user** | **FEASIBLE** | Medium | Session file named `sessions/google_flow_<userId>.json` or encrypted and stored in MongoDB under `GoogleFlowSession` model. |

### 6.2 Major Technical Challenges & Constraints

1. **Google Bot Detection ("This browser or app may not be secure"):**
   - Standard automated Chromium launched by Playwright has `navigator.webdriver = true` and lacks standard Chrome flags. Google's sign-in page aggressively rejects automated Chromium instances with `403 disallowed_useragent` or "This browser or app may not be secure".
   - **Mitigation:** Playwright must use a real installed Google Chrome channel (`channel: 'chrome'`), launch with `--disable-blink-features=AutomationControlled`, and use real viewport/user-agent settings.

2. **Node.js vs. Python Architecture Decision:**
   - The user request specifies: *"UniPilot AI will use Google Flow through Python Playwright browser automation"*.
   - The existing UniPilot backend is Node.js / Express.
   - To integrate Python Playwright cleanly:
     - **Option A (Subprocess / CLI Runner):** Node.js executes `py -m src.automation.google_flow_runner --user <id>` via `child_process.spawn`.
     - **Option B (Python Microservice / Worker):** A lightweight FastAPI/Flask worker running on an internal port (e.g. 5005) or background task queue communicating with Express via HTTP.
     - **Recommendation:** Option A (direct Python CLI script with structured JSON output) is optimal for local development and avoids managing a second long-running daemon. Option B is suitable if concurrent long-lived browser sessions must be pooled.

3. **Headed vs. Headless Operation:**
   - Initial connection MUST be **headed** (visible browser window) because the human user must enter their credentials and complete 2FA.
   - Subsequent image generation calls can run **headless** using the saved `storageState.json` (cookies & tokens), provided the session has not expired.

---

## 7. Multi-User Session Architecture

### 7.1 Architecture Design

```
UniPilot Student A  ──>  req.user._id (User A)  ──>  storage/sessions/user_<idA>/  ──>  Google Flow Context A
UniPilot Student B  ──>  req.user._id (User B)  ──>  storage/sessions/user_<idB>/  ──>  Google Flow Context B
UniPilot Student C  ──>  req.user._id (User C)  ──>  storage/sessions/user_<idC>/  ──>  Google Flow Context C
```

### 7.2 Core Isolation Rules

1. **Filesystem Directory Isolation:**
   - Each student's session is stored in a sandboxed path: `backend/storage/browser_sessions/<userId>/`.
   - Contains `storage_state.json` (Playwright cookies, origins, localStorage) and `user_data_dir/` (browser cache and IndexedDB).
2. **Database Tracking Model (`GoogleFlowSession`):**
   ```javascript
   {
     userId: ObjectId (ref: 'User', unique: true, index: true),
     status: 'connected' | 'disconnected' | 'expired' | 'connecting',
     googleEmail: String, // Masked or display only, e.g. "v***@gmail.com"
     connectedAt: Date,
     lastUsedAt: Date,
     sessionStoragePath: String,
     isSessionValid: Boolean
   }
   ```
3. **Session Reusability & Logout Decoupling:**
   - When a student logs out of UniPilot AI, their JWT is revoked via `tokenVersion`. Their Google Flow session on disk remains intact.
   - When the student logs back into UniPilot AI, their Google Flow session remains `connected` and is reused on their next image request.
4. **Session Disconnection & Cleanup:**
   - Clicking "Disconnect" in Settings deletes the physical directory `backend/storage/browser_sessions/<userId>/` and marks the database session `disconnected`.
5. **Concurrency & Locking:**
   - Chromium locks `SingletonLock` on its profile directory. If two image requests arrive simultaneously for User A, a per-user async mutex (`async-mutex` or in-memory queue) must queue the second request until the first browser task finishes.

---

## 8. Image Generation Pipeline Analysis

### 8.1 Pipeline Stage Comparison (Current vs. Required)

| Stage | Required Behavior | Current Code Status | Gap / What is Missing |
| :--- | :--- | :--- | :--- |
| **1. User Chat** | User types query in chat | **IMPLEMENTED** | Operational in `UserInteractionPage.jsx`. |
| **2. Intent Detection** | Classify query as text or image | **IMPLEMENTED** | Multi-tier intent detection in `imageIntent.service.js` classifies `NORMAL_CHAT`, `IMAGE_GENERATION`, and `IMAGE_EDITING_OR_FOLLOW_UP` with context-aware history checking and fast-path filter. |
| **3. AI Prompt Enhancement** | Turn brief query into descriptive visual prompt | **IMPLEMENTED** | `promptEnhancer.service.js` uses student's BYOK LLM to generate descriptive visual prompts with lighting, composition, style, camera angle, and surface textures. |
| **4. Session Check** | Check if Google Flow is connected | **NOT IMPLEMENTED** | Does not check `GoogleFlowSession`. Must prompt user to connect in Settings if disconnected. |
| **5. Playwright Automation** | Open browser, navigate to Google Flow | **PARTIALLY IMPLEMENTED (STUBBED)** | Code currently uses mock SVG and Unsplash placeholder. |
| **6. Image Generation** | Type enhanced prompt into Google Flow and generate | **NOT IMPLEMENTED** | Selector automation on Google Flow / ImageFX is missing. |
| **7. Image Retrieval** | Download generated image from DOM/canvas | **NOT IMPLEMENTED** | Image download and local file storage is missing. |
| **8. Backend Storage** | Store image in `backend/uploads/generated_images/` | **NOT IMPLEMENTED** | No local storage pipeline for generated images. |
| **9. Chat Display** | Display image in chat stream with zoom & download | **PARTIALLY IMPLEMENTED** | Renders image tag and Mermaid diagram, but lacks full media preview controls. |
| **10. Generation History** | Persist image metadata in `ImageJob` | **PARTIALLY IMPLEMENTED** | Stored in `ImageJob` model, but no gallery or session filter exists. |

---

## 9. Security and Reliability Findings

1. **Credential Protection (Strict Compliance):**
   - **Finding:** The system currently adheres strictly to `prompts/SECURITY.md`. It never stores passwords in plaintext, never stores Google passwords, and uses AES-256-GCM for API keys.
   - **Recommendation for Google Flow:** Maintain this standard. UniPilot must never request, handle, or store Google account passwords. The user must authenticate directly in the official Google browser interface.
2. **Storage State Cookie Encryption:**
   - **Finding:** Playwright's `storageState.json` stores Google session cookies (`SID`, `HSID`, `SSID`, etc.). If saved as plaintext JSON on disk, an attacker with server filesystem access could hijack the session.
   - **Recommendation:** Encrypt the `storageState.json` file at rest using the existing `encryptApiKey` AES-256-GCM utility, or store it in a directory with strict OS-level permissions (`0700`).
3. **Preventing Path Traversal on Session Directories:**
   - **Finding:** Session paths must strictly use `req.user._id.toString()` validated as a MongoDB ObjectId to prevent directory traversal (`../../`).
4. **Rate Limiting & Automation Timeouts:**
   - **Finding:** Google Flow may throttle rapid generation. The system needs a cooldown timer (e.g. 1 generation per 30s per user) and an automation timeout (e.g. 60s) to prevent hanging browser processes.
5. **Git Ignore Protection:**
   - **Finding:** `.gitignore` must explicitly ignore `backend/storage/browser_sessions/` and `backend/uploads/generated_images/` to prevent committing session tokens or generated media to version control.

---

## 10. Missing Functionality Summary

1. **Python Playwright Environment & Automation Scripts:**
   - No Python Playwright scripts exist.
   - `playwright` is not installed.
2. **Google Flow Connection Settings UI:**
   - No UI tab in `SettingsPage.jsx` for Google Flow status, "Connect Account", "Disconnect", or session health indicators.
3. **Google Flow Session Data Model & Backend Controller:**
   - No `GoogleFlowSession` Mongoose model.
   - No API routes for `/api/v1/google-flow/status`, `/connect`, `/disconnect`.
4. **Intelligent Image Intent Detection & Prompt Enhancer:**
   - **RESOLVED (Implemented in Phase 2):** `imageIntent.service.js` provides multi-tier intent detection (`NORMAL_CHAT`, `IMAGE_GENERATION`, `IMAGE_EDITING_OR_FOLLOW_UP`), and `promptEnhancer.service.js` produces rich visual prompts via the student's BYOK LLM without fake image mockups.
5. **Playwright Google Flow Automator (Connect & Generate):**
   - Missing automated connection detection.
   - Missing input filling, generation trigger, and image extraction on Google Flow.
6. **Local Image Download & Media Serving:**
   - Missing file downloader to save the generated image locally and serve it via `/api/v1/media/image/:id`.
7. **Assistant History Message Construction Fix:**
   - **RESOLVED (Fixed in Phase 2):** `backend/src/services/conversation.service.js` now imports and constructs `AIMessage` for assistant messages and `HumanMessage` for user messages.

---

## 11. Existing Components to Reuse

The following existing components are robust, tested, and will be directly reused:

1. **BYOK Infrastructure (`backend/src/services/llm.service.js`, `backend/src/ai/llm/`):**
   - Decrypted key resolution, encryption utilities, model adapters, and error normalizer will be reused for conversational chat and prompt enhancement.
2. **Academic Conversation Service & Model (`backend/src/services/conversation.service.js`, `backend/src/models/conversation.model.js`):**
   - Already provides conversation CRUD, thread persistence, grounded document citations, and feedback tracking.
3. **User Interaction Page (`frontend/src/pages/UserInteractionPage.jsx`):**
   - Already features thread management, context switching, message lists, and an `activeImageJob` display card with approval and Mermaid diagram rendering.
4. **Authentication & Token Middleware (`backend/src/middleware/auth.middleware.js`):**
   - Validates student identity and provides `req.user._id` for tenant isolation.
5. **Settings Page Layout (`frontend/src/pages/SettingsPage.jsx`):**
   - Already implements tabs, feedback banners, and clean styling. We will add a 4th tab for Google Flow.
6. **Image Job Model (`backend/src/models/imageJob.model.js`):**
   - Already tracks `prompt`, `status`, `screenshotData`, `imageUrl`, and `imageFormat`. Can be extended with `enhancedPrompt` and `storagePath`.

---

## 12. Four-Phase Implementation Roadmap

Based on the actual codebase findings, the implementation must proceed across the following four phases:

### Phase 2 — Real AI Chat Backend & Intent Routing (COMPLETED)
- **Goals:** Enhance conversational chat, fix history message roles (`AIMessage`), implement LLM-based image intent detection, and build the visual prompt enhancer.
- **Tasks Completed:**
  1. Fixed `conversation.service.js` to import and construct `AIMessage` for assistant messages.
  2. Implemented `detectImageIntent(messageText, userId)` with multi-tier detection (fast-path filter, BYOK LLM structured classification, and history context checking).
  3. Implemented `enhanceImagePrompt(userQuery, context, userId)` using the student's BYOK LLM with `validateEnhancedPrompt` structured validation.
  4. Integrated intent routing into `conversation.service.js` preserving authentic BYOK text chat and routing image queries to `ImageJob` with `status: 'preparing'` without fake URLs.
  5. Built comprehensive 14-test suite (`backend/tests/chat-phase2.test.js`) verifying roles, fast-path, classification, prompt expansion, follow-ups, and isolation. All 191/191 tests passing.
- **Files Modified/Created:**
  - `backend/src/services/conversation.service.js` (modified)
  - `backend/src/services/image/imageIntent.service.js` (new)
  - `backend/src/services/image/promptEnhancer.service.js` (new)
  - `backend/src/ai/prompts/promptTemplates.js` (added `IMAGE_INTENT_PROMPT`, `IMAGE_ENHANCEMENT_PROMPT`)
  - `backend/src/ai/parsers/structuredParser.js` (added `validateImageIntent`, `validateEnhancedPrompt`)
  - `backend/src/controllers/learningSession.controller.js` (fixed raw `textContent` upload guard)
  - `backend/tests/chat-phase2.test.js` (new test suite, 14 passing tests)

### Phase 3 — Google Flow Settings & Authentication
- **Goals:** Build the Google Flow settings tab, connect/disconnect API, Python Playwright launcher for manual Google login, and persistent session storage.
- **Tasks:**
  1. Create `backend/src/models/googleFlowSession.model.js`.
  2. Create Python Playwright automation script `backend/src/automation/google_flow_auth.py` that launches Chrome headed, lets user log in, waits for post-login URL, and dumps `storage_state.json`.
  3. Build `backend/src/controllers/googleFlow.controller.js` and `backend/src/routes/googleFlow.routes.js` (`GET /status`, `POST /connect`, `POST /disconnect`).
  4. Add "Google Flow" tab to `frontend/src/pages/SettingsPage.jsx` showing connection status, account email, "Connect Account" button, and "Disconnect" button.
- **Files Modified/Created:**
  - `backend/src/models/googleFlowSession.model.js` (new)
  - `backend/src/automation/google_flow_auth.py` (new)
  - `backend/src/services/image/googleFlowAuth.service.js` (new)
  - `backend/src/controllers/googleFlow.controller.js` (new)
  - `backend/src/routes/googleFlow.routes.js` (new)
  - `frontend/src/pages/SettingsPage.jsx` (modified)
  - `frontend/src/services/googleFlow.service.js` (new)

### Phase 4 — Google Flow Image Generation Pipeline
- **Goals:** Automate image generation in Google Flow using saved session state, download generated images, save locally, and stream to chat.
- **Tasks:**
  1. Create Python Playwright script `backend/src/automation/google_flow_generate.py` that loads user's `storage_state.json`, navigates to generation page, fills enhanced prompt, waits for generated image element, downloads image buffer, and outputs metadata JSON.
  2. Wire `createImageJob` in `conversation.service.js` to dispatch the Python automation worker with concurrency lock.
  3. Build local image storage service saving files to `backend/uploads/generated_images/<jobId>.png`.
  4. Serve static images via Express route `/api/v1/media/image/:jobId`.
  5. Update `UserInteractionPage.jsx` to render the downloaded image in the chat stream with full preview, zoom, and download options.
- **Files Modified/Created:**
  - `backend/src/automation/google_flow_generate.py` (new)
  - `backend/src/services/image/imageGeneration.service.js` (new)
  - `backend/src/controllers/imageJob.controller.js` (modified)
  - `frontend/src/pages/UserInteractionPage.jsx` (modified)

### Phase 5 — Multi-User Integration, Security Testing & Verification
- **Goals:** Comprehensive multi-user testing, session isolation validation, failure recovery, automated tests, and documentation.
- **Tasks:**
  1. Test concurrent requests from User A and User B to ensure zero cross-talk between browser contexts.
  2. Test session expiry handling (reauthentication prompt in Settings when cookies expire).
  3. Test fallback behavior: if Google Flow session is missing or fails, seamlessly fall back to BYOK DALL-E or Mermaid technical diagram.
  4. Write automated tests for Google Flow session endpoints and image job workflows.
  5. Update canonical documentation (`PROGRESS.md`, `CHANGELOG.md`, `API_DOCUMENTATION.md`, `DATABASE_SCHEMA.md`).

---

## 13. Risks and Technical Limitations

1. **Google Account Bot Detection:**
   - Google continuously updates its automated browser fingerprinting. Automated Chromium may be blocked.
   - *Mitigation:* Launch Playwright pointing to the user's local installed Google Chrome executable (`channel: 'chrome'`) rather than generic Chromium, and apply stealth arguments.
2. **Google Flow UI Selector Changes:**
   - Web application DOM trees change periodically, which could break CSS or XPath selectors.
   - *Mitigation:* Use resilient text-based and role-based locators (e.g. `page.getByRole('textbox')`, `page.getByPlaceholder(...)`) with timeout fallbacks.
3. **Session Expiration:**
   - Google sessions eventually expire or require periodic re-verification.
   - *Mitigation:* Catch navigation redirects to Google sign-in during generation, mark `GoogleFlowSession.status = 'expired'`, and notify the student with a one-click "Reconnect in Settings" prompt.
4. **Host Environment Dependencies:**
   - Python 3.11.9 is installed on Windows, but `playwright` package and browser binaries must be installed via pip (`py -m pip install playwright && py -m playwright install chromium`).

---

## 14. Recommended Implementation Order

```mermaid
flowchart TD
    A["Phase 1: Architecture Audit (COMPLETE)"] --> B["Phase 2: AI Chat Backend & Intent Routing (COMPLETE)"]
    B --> C["Phase 3: Google Flow Settings & Authentication (NEXT)"]
    C --> D["Phase 4: Google Flow Image Generation Pipeline"]
    D --> E["Phase 5: Multi-User Integration & Testing"]
```

1. **Phase 1 (Complete):** Architecture Audit completed and verified.
2. **Phase 2 (Complete):** Fixed `AIMessage` history role, implemented multi-tier image intent classifier, built BYOK prompt enhancer, and verified with 191/191 passing tests.
3. **Phase 3 (Next - Awaiting Approval):** Install Python Playwright, build Google Flow Settings UI, manual login automation, and encrypted session storage.
4. **Phase 4:** Google Flow image generation automation, image download, local storage, and chat rendering.
5. **Phase 5:** Multi-user isolation verification, automated tests, and documentation updates.

---

> [!IMPORTANT]
> **Implementation Status:** PHASE 2 IS COMPLETE. All conversational history roles are corrected, intelligent image intent detection and visual prompt enhancement are active, and 100% of automated tests pass (159 backend + 32 frontend = 191/191 tests).
>
> **Execution Stop:** In accordance with Task 7 and Completion Conditions of `ai_core_logic/phase2.md`, execution has **STOPPED**. Please provide explicit approval before proceeding to Phase 3.
