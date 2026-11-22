# UNIPILOT AI — PHASE 3 IMPLEMENTATION
## Google Flow Settings, Manual Authentication & Secure Persistent Sessions

You are working as a Senior Full-Stack Engineer, Backend Architect, Security Engineer, and Playwright Automation Engineer on **UniPilot AI**, an existing MERN-based academic AI platform.

Your task is to implement **PHASE 3 ONLY — GOOGLE FLOW SETTINGS & AUTHENTICATION**.

This is an existing application. You must inspect the actual repository and understand its architecture before making changes.

Do not blindly create files based on assumptions.

---

# 1. PROJECT CONTEXT

UniPilot AI currently has:

- React + Vite frontend.
- Node.js + Express backend.
- MongoDB with Mongoose.
- JWT authentication and protected routes.
- Multi-user ownership isolation.
- LangChain.js and LangGraph.js.
- BYOK integration with Gemini, Groq, OpenRouter, OpenAI and Anthropic.
- AES-256-GCM encryption utilities.
- User Interaction workspace at `/user-interaction`.
- Existing ImageJob model.
- Existing Settings page with tab-based navigation.
- Existing image intent detection and prompt enhancement from Phase 2.

Phase 1 and Phase 2 are considered complete.

Phase 2 already routes image-generation requests into ImageJob records with `status: 'preparing'`.

**Phase 3 must establish a real Google Flow account connection. It must not implement image generation.**

Refer to the existing project documentation and actual source code, especially:

- `prompts/PROJECT.md`
- `prompts/ARCHITECTURE.md`
- `prompts/SECURITY.md`
- `prompts/DATABASE_SCHEMA.md`
- `prompts/API_DOCUMENTATION.md`
- `prompts/IMPLEMENTATION_RULES.md`
- `prompts/AGENT_WORKFLOW.md`
- `ai_core_logic/phase1.md`
- `ai_core_logic/phase2.md`
- `CORE_AI_BACKEND_AUDIT.md`
- `PHASE_2_FINAL_VERIFICATION.md` (if present)

The existing Phase 3 roadmap is the primary scope reference.

# 2. PHASE 3 OBJECTIVE

Implement a secure Google Flow integration that allows each authenticated UniPilot student to:

1. Open Settings.
2. Navigate to a new Google Flow tab.
3. Click Connect Account.
4. Launch a visible browser on their own Windows machine.
5. Manually sign in to their Google account.
6. Complete any Google verification, 2FA or CAPTCHA themselves.
7. Return to UniPilot after authentication.
8. Save the authenticated browser session securely.
9. View their connection status.
10. Disconnect their Google account whenever they want.

The connection must persist across application restarts, subject to Google's session validity.

The system must never ask users to enter their Google password into UniPilot.

# 3. CRITICAL ARCHITECTURE INVESTIGATION — DO THIS FIRST

Before coding, inspect the actual application execution topology.

Determine:

- Is the Express backend running directly on the user's Windows machine?
- Is the backend running inside Docker, WSL or another environment?
- Is the backend intended to be deployed remotely?
- Can the backend process safely launch a visible browser on the user's desktop?
- Is there an existing desktop application or local agent?
- How does the frontend communicate with the backend?

**Important technical constraint:**

A remote/cloud Express server cannot directly launch a visible Chrome window on the student's personal Windows desktop.

Do not pretend that a backend process on a remote server can launch the user's local browser.

Choose an architecture based on actual repository findings.

Preferred implementation order:

**Option A — Local backend**

If the backend is genuinely running on the user's Windows machine, implement a local headed Playwright browser launcher.

**Option B — Remote backend or isolated server**

If the backend cannot access the student's desktop, implement a clearly separated local authentication agent/bridge that runs on Windows and communicates securely with the authenticated UniPilot backend.

The local agent must:

- Run only on the student's machine.
- Launch the visible browser locally.
- Receive only the minimum required connection instruction.
- Authenticate with the UniPilot backend using a secure, short-lived, user-bound mechanism.
- Never expose Google session data to unrelated users.
- Send the authenticated session securely to the backend, or retain it locally if the architecture requires local-only session storage.
- Validate the origin and authenticity of backend requests.
- Never create an unrestricted local HTTP endpoint.

Do not implement an insecure localhost endpoint that accepts arbitrary requests from websites.

If neither architecture can be safely implemented within the existing application, STOP and provide the exact blocker and a recommended architecture. Do not produce fake connection functionality.

Document the chosen architecture and its trade-offs before implementation.

# 4. BACKEND IMPLEMENTATION

## 4.1 Google Flow Session Model

Create:

`backend/src/models/googleFlowSession.model.js`

Inspect existing Mongoose conventions before creating the schema.

The model should support fields equivalent to:

- `userId`
- `status`
- `accountEmail` (only when reliably obtained)
- `encryptedSessionData`
- `encryptionIv`
- `encryptionAuthTag`
- `connectedAt`
- `lastVerifiedAt`
- `expiresAt` (optional)
- `lastErrorCode` (safe error code only)
- `createdAt`
- `updatedAt`

Suggested status values:

- `disconnected`
- `connecting`
- `connected`
- `expired`
- `error`

Requirements:

1. Each user must have their own session record.
2. Enforce a unique index on `userId`.
3. Never return encrypted session data through ordinary API responses.
4. Never return raw cookies, access tokens or refresh tokens to the frontend.
5. Never log session contents.
6. Use the project's existing encryption utility where appropriate.
7. If the existing encryption helper is not suitable for the payload, extend it carefully without breaking existing BYOK encryption.
8. Validate all state transitions.
9. Prevent one user from reading or deleting another user's session.

Do not store a Google password.

## 4.2 Encryption

Inspect:

`backend/src/utils/encryption.js`

Use authenticated encryption such as AES-256-GCM, following the project's existing implementation.

Requirements:

- Unique cryptographically secure IV for every encryption operation.
- Store authentication tag.
- Never store plaintext session state in MongoDB.
- Never place encryption keys in source code.
- Never send encryption keys to the frontend.
- Do not reuse BYOK secrets or modify the existing BYOK architecture unnecessarily.
- Handle decryption failures safely.
- Redact all sensitive data from logs and exceptions.

If session storage is kept locally instead of in MongoDB, explain the security model and ensure access restrictions and encryption at rest are implemented.

## 4.3 Python Playwright Authentication Script

Create:

`backend/src/automation/google_flow_auth.py`

Use Python Playwright.

The script must launch a visible browser.

Conceptual flow:

1. Start a visible Chrome session.
2. Navigate to the official Google Flow entry point.
3. Allow the user to manually authenticate.
4. Allow the user to handle 2FA, CAPTCHA and other Google verification.
5. Detect successful navigation to an authenticated Flow page.
6. Confirm that the session appears authenticated without attempting to bypass any security challenge.
7. Capture the authenticated browser storage state.
8. Return the result to the trusted session-management service.
9. Close the browser cleanly when the workflow finishes.

Important:

- Do not use stealth plugins.
- Do not use anti-detection patches.
- Do not spoof browser fingerprints.
- Do not bypass CAPTCHA.
- Do not bypass 2FA.
- Do not automate password entry.
- Do not ask the user to provide credentials in chat or UniPilot.
- Do not scrape unrelated Google account information.
- Do not assume a particular Flow URL is valid without verifying it.
- Use the official Google Flow entry point and verify the actual destination.
- Do not use a fake success response when login fails.

Use reliable Playwright APIs and robust timeouts.

The browser must be visibly accessible to the student.

If Google blocks automation or requires additional verification, show a clear message and let the user resolve it manually.

### Browser lifecycle

Implement:

- Browser launch.
- Authentication wait.
- Successful login detection.
- Timeout handling.
- Browser closure.
- Cancellation handling.
- Cleanup after errors.

Avoid leaving orphan browser processes.

# 5. GOOGLE FLOW AUTHENTICATION SERVICE

Create:

`backend/src/services/image/googleFlowAuth.service.js`

Responsibilities:

- Start authentication.
- Manage connection lifecycle.
- Coordinate with the local browser launcher/agent.
- Validate authentication results.
- Encrypt session state.
- Persist session records.
- Retrieve connection status.
- Disconnect the account.
- Detect expired sessions.
- Handle reconnection.

Use a clear service architecture.

Do not put all authentication logic inside controllers.

Do not mix this service with the existing Phase 2 image intent classifier or prompt enhancer.

### Connection lifecycle

Implement a well-defined lifecycle:

`disconnected → connecting → connected`

Failure paths:

`connecting → error`

Expired session:

`connected → expired`

Disconnect:

`connected/expired/error → disconnected`

Make transitions safe against duplicate requests and race conditions.

If the user clicks Connect multiple times, prevent multiple simultaneous authentication sessions for the same user.

# 6. BACKEND CONTROLLER AND ROUTES

Create:

`backend/src/controllers/googleFlow.controller.js`

Create:

`backend/src/routes/googleFlow.routes.js`

Implement these endpoints:

## GET /api/v1/google-flow/status

Return safe connection information.

Example response:

{
  "success": true,
  "data": {
    "status": "connected",
    "connected": true,
    "accountEmail": "student@example.com",
    "connectedAt": "ISO_TIMESTAMP",
    "lastVerifiedAt": "ISO_TIMESTAMP"
  }
}

This is an illustrative response, not a hardcoded value.

Never return cookies or storage state.

## POST /api/v1/google-flow/connect

Responsibilities:

- Require authenticated UniPilot user.
- Check for an existing active authentication process.
- Start the appropriate local browser authentication workflow.
- Return an appropriate connection/job identifier or connection state.
- Handle local-agent availability and timeout conditions.
- Persist the session only after successful authentication.

Do not mark the user connected merely because the browser opened.

## POST /api/v1/google-flow/disconnect

Responsibilities:

- Authenticate the UniPilot user.
- Delete or revoke their stored session.
- Clear sensitive temporary files.
- Cancel active authentication where possible.
- Update the connection status.
- Return a safe confirmation.

The disconnect operation must affect only the authenticated user.

### Additional endpoint if necessary

If the architecture requires asynchronous browser authentication, introduce a secure status/polling endpoint.

Document why it is necessary.

Do not introduce unnecessary APIs.

### Middleware

Use the existing authentication middleware.

Do not create a second authentication system.

Apply ownership checks consistently.

Mount the routes in the existing application router using the repository's established conventions.

# 7. FRONTEND IMPLEMENTATION

Modify:

`frontend/src/pages/SettingsPage.jsx`

Create:

`frontend/src/services/googleFlow.service.js`

Inspect the existing Settings tabs and reusable components first.

Do not redesign the entire Settings page.

Add a new tab:

**Google Flow**

The tab must follow UniPilot's existing design system.

## UI states

### State 1: Disconnected

Show:

- Google Flow title.
- Short explanation.
- Disconnected status badge.
- Connect Account button.
- Security information explaining manual Google login.

### State 2: Connecting

Show:

- Connecting status.
- Clear instructions to complete login in the opened browser.
- Loading indicator.
- Cancel option if supported.
- Helpful timeout/retry message.

Do not leave the screen loading indefinitely.

### State 3: Connected

Show:

- Connected status badge.
- Account email, only if reliably obtained.
- Connection date.
- Last verified date.
- Disconnect button.

Never display cookies, tokens or session storage.

### State 4: Expired

Show:

- Session expired status.
- Explanation that Google requires reauthentication.
- Reconnect button.

### State 5: Error

Show:

- Clear error description.
- Retry action where appropriate.
- No internal stack traces or sensitive information.

## UI design requirements

Use the existing UniPilot visual identity:

- Cobalt Blue.
- Tangerine.
- Cloud White.
- Manrope headings.
- Inter body text.
- JetBrains Mono for technical information.

Maintain:

- Responsive design.
- Existing spacing system.
- Existing buttons, cards, badges, alerts and modals.
- Consistent loading states.
- Accessible focus states.
- Clear error messages.

Do not introduce an unrelated visual theme.

Do not use placeholder connection status.

All UI controls must call real APIs.

# 8. FRONTEND SERVICE

Create:

`frontend/src/services/googleFlow.service.js`

Implement functions equivalent to:

- `getStatus()`
- `connect()`
- `disconnect()`

Use the existing API client and authentication conventions.

Requirements:

- No session cookies or tokens stored in localStorage.
- No Google credentials stored in browser storage.
- Correct loading and error handling.
- Safe response parsing.
- Handle network errors.
- Avoid duplicate connection requests.
- Refresh status after connection completes.

If asynchronous connection is used, implement controlled polling with:

- A reasonable polling interval.
- A maximum timeout.
- Cleanup when the component unmounts.
- No infinite polling.
- Clear failure and cancellation states.

# 9. SESSION EXPIRY AND RECONNECTION

Implement a reliable strategy for session validation.

Do not claim a session is permanently valid just because it was saved.

Requirements:

1. Store the last successful verification timestamp.
2. Detect obvious authentication redirects to Google sign-in when verification is performed.
3. Mark a session as expired when authentication is confirmed to be invalid.
4. Do not classify temporary network failures as expired sessions.
5. Notify the user in Settings.
6. Provide a reconnect action.

Do not repeatedly contact Google in the background without a clear reason.

Do not introduce unsupported assumptions about Google Flow session lifetime.

# 10. SECURITY REQUIREMENTS — MANDATORY

The following are non-negotiable:

1. No Google password collection.
2. No Google password storage.
3. No CAPTCHA bypass.
4. No 2FA bypass.
5. No stealth or anti-detection techniques.
6. No exposure of browser storage state to the frontend.
7. No plaintext session persistence.
8. No cross-user session access.
9. No unrestricted localhost control endpoint.
10. No session information in application logs.
11. No hardcoded encryption secrets.
12. No fake connected state.
13. No fake account email.
14. No fake successful authentication.
15. No automatic fallback that silently uses another image provider.
16. No changes to the existing BYOK security implementation unless strictly necessary and backward compatible.

Use the authenticated user's `req.user._id` as the source of identity.

Never trust a client-supplied `userId` to decide which session to access.

Validate all input and sanitize error responses.

# 11. TESTING REQUIREMENTS

Create appropriate automated tests.

At minimum, cover:

### Model and service tests

- Create a disconnected session.
- Start connection.
- Save an authenticated session.
- Verify encryption/decryption round trip.
- Ensure stored session data is not plaintext.
- Reject invalid state transitions.
- Detect expired sessions.
- Disconnect and remove sensitive data.
- Handle authentication timeout.
- Handle browser launch failure.
- Handle invalid session data.

### API tests

- Authenticated user can retrieve their own status.
- Unauthenticated user receives 401.
- User A cannot access User B's session.
- User A cannot disconnect User B's session.
- Duplicate connect requests are handled safely.
- Failed authentication does not create a connected session.
- Disconnect clears only the current user's session.

### Frontend tests

- Disconnected UI renders correctly.
- Connect button calls the API.
- Connecting state appears.
- Successful connection updates the UI.
- Expired state shows reconnect.
- Disconnect calls the API.
- API failures display useful messages.
- No sensitive data is rendered.

### Browser automation tests

Do not depend on a real Google login for routine automated tests.

Use mocked browser interactions or controlled test fixtures for unit/integration tests.

If a live manual login test is performed, report it separately and clearly.

Never claim a live Google authentication succeeded unless it was actually completed.

# 12. DOCUMENTATION UPDATES

After implementation, update the canonical project documentation:

- `prompts/API_DOCUMENTATION.md`
- `prompts/DATABASE_SCHEMA.md`
- `prompts/SECURITY.md`
- `prompts/PROGRESS.md`
- Root `PROGRESS.md`
- Root `CHANGELOG.md`
- Any relevant architecture documentation.

Create:

`PHASE_3_IMPLEMENTATION_REPORT.md`

The report must contain:

1. Architecture investigation findings.
2. Chosen browser execution architecture.
3. Files created.
4. Files modified.
5. Database schema details.
6. Encryption approach.
7. API documentation.
8. Frontend implementation details.
9. Security decisions.
10. Automated test results.
11. Production build result.
12. Known limitations.
13. Manual steps required by the user.
14. Confirmation that Phase 4 was not started.

Do not mark features completed if they are only planned.

# 13. STRICT SCOPE BOUNDARIES

This task is Phase 3 ONLY.

DO NOT implement:

- Google Flow image generation.
- Automatic prompt submission to Google Flow.
- Image downloading.
- Generated image storage.
- Image streaming into chat.
- Image preview or zoom functionality.
- Phase 4 image generation workers.
- Phase 5 multi-user end-to-end verification campaign.
- New AI providers.
- Unrelated UI redesigns.
- Unrelated database schema migrations.
- Changes to existing Exam Rescue workflows.
- Changes to Lecture-to-Learning workflows.

Preserve existing application behavior.

Do not remove or replace the Phase 2 intent detection and prompt enhancement services.

Do not introduce mock image URLs or placeholder successful jobs.

# 14. EXECUTION WORKFLOW

Follow this order:

**Step 1 — Repository investigation**

Inspect the actual codebase, dependencies, authentication, encryption, settings, routing, existing image services, and documentation.

**Step 2 — Architecture feasibility**

Determine whether the backend can launch a browser on the user's Windows desktop.

Choose local backend or secure local-agent architecture.

Document the decision.

**Step 3 — Implementation plan**

List the files to create and modify, data flow, API contracts, security controls, and testing strategy.

**Step 4 — Backend implementation**

Implement the model, encryption integration, authentication service, browser launcher/bridge, controller and routes.

**Step 5 — Frontend implementation**

Implement the Google Flow Settings tab and API service.

**Step 6 — Automated testing**

Run the relevant tests and all existing backend/frontend regression tests.

**Step 7 — Production build**

Run the production build and inspect errors and warnings.

**Step 8 — Documentation**

Update the canonical documentation and create the implementation report.

**Step 9 — Final review**

Inspect the final diff for:

- Unrelated changes.
- Hardcoded secrets.
- Sensitive logs.
- Missing ownership checks.
- Plaintext session storage.
- Fake success states.
- Insecure local-agent endpoints.
- Broken existing APIs.
- Incomplete UI states.

# 15. COMPLETION CONDITIONS

Phase 3 is complete only when:

- The actual execution architecture is documented and feasible.
- The Google Flow Settings tab works.
- Connect Account initiates the real manual login workflow.
- The browser opens on the student's own machine.
- The student can complete Google authentication manually.
- A successful session is securely persisted.
- Session information is isolated per UniPilot user.
- Status API works.
- Disconnect API works.
- Reconnection and expiry handling work.
- Existing functionality remains intact.
- Automated tests pass.
- Production build passes.
- Documentation is updated.
- Implementation report is created.

If any of these requirements cannot be completed, clearly identify the blocker. Do not claim Phase 3 is fully complete.

# 16. FINAL STOP CONDITION

After Phase 3 implementation and verification:

STOP.

Do not start Phase 4.

Do not start image generation automation.

Do not automatically continue to the next phase.

Wait for explicit approval.

Provide a concise but detailed final report containing:

- What was implemented.
- Architecture selected and why.
- Files created and modified.
- APIs added.
- Security protections.
- Tests executed and exact results.
- Production build output and exit code.
- Manual setup steps for Windows.
- Known limitations.
- Anything requiring my decision.

**Most important instruction: Build real functionality, not a demonstration. Never fake a Google connection or claim that authentication works without evidence.**