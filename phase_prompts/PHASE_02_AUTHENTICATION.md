# PHASE 02 – AUTHENTICATION AND AUTHORIZATION
## Roadmap mapping: Phase 3

Act as a senior full-stack security engineer. Implement secure authentication for UniPilot AI using the existing architecture.

### 1. Mandatory documentation reading

Read the complete contents of all 21 Markdown files in `prompts/`:

- `PROJECT.md`
- `REQUIREMENTS.md`
- `AGENTS.md`
- `ARCHITECTURE.md`
- `TECH_STACK.md`
- `DESIGN_SYSTEM.md`
- `API_DOCUMENTATION.md`
- `SECURITY.md`
- `DATABASE_SCHEMA.md`
- `AI_AGENT_DESIGN.md`
- `FOLDER_STRUCTURE.md`
- `DEVELOPMENT_ROADMAP.md`
- `IMPLEMENTATION_RULES.md`
- `AGENT_WORKFLOW.md`
- `PHASE_EXECUTION_TEMPLATE.md`
- `ERROR_HANDLING.md`
- `ENVIRONMENT_SETUP.md`
- `TEST_PLAN.md`
- `PROGRESS.md`
- `CHANGELOG.md`
- `README.md`

Also inspect `.env.example`, `.gitignore`, the complete current repository, and `phase_prompts/PHASE_02_AUTHENTICATION.md`.

Read actual file contents, not just filenames. Re-read them even if they were read during the previous phase. Verify Phase 1 is completed before proceeding. If not, report blockers instead of assuming it is complete.

### 2. Objective

Implement registration, login, logout, authentication middleware and authorization according to `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md` and `SECURITY.md`.

Do not independently change the documented authentication strategy.

### 3. Backend implementation

**User model**
- Implement the documented User schema.
- Add required validation, unique email constraints and indexes.
- Store password hashes, never plaintext passwords.
- Follow documented timestamps and field naming.

**Registration**
- Validate and normalize user input.
- Validate email and password requirements.
- Hash passwords securely.
- Prevent duplicate accounts.
- Return safe user information only.

**Login**
- Validate credentials.
- Verify password hashes.
- Return generic authentication errors where appropriate.
- Issue credentials using the documented session/token strategy.
- Implement documented expiry and refresh behavior.

**Logout**
- Invalidate sessions or tokens according to the chosen architecture.
- Handle refresh-token rotation and revocation if documented.

**Authentication middleware**
- Validate incoming credentials.
- Reject expired, invalid or revoked credentials.
- Attach trusted authenticated-user identity to the request.
- Never trust a client-supplied user ID as proof of identity.

**Authorization**
- Create reusable authorization and ownership-checking utilities.
- Ensure future user-specific resources are isolated by authenticated user identity.
- Prevent users from accessing another user's resources by modifying IDs.

### 4. Frontend implementation

Implement only the authentication screens and flows:
- Registration page.
- Login page.
- Form validation.
- Loading and error states.
- Authentication state handling.
- Protected-route handling.
- Logout.

Follow `prompts/DESIGN_SYSTEM.md`.

Use the secure storage strategy documented in `SECURITY.md`. Do not store passwords, LLM API keys or sensitive credentials in browser storage. Prefer secure, HTTP-only cookies if that is the documented architecture.

### 5. Security requirements

Implement the documented protections:
- Secure password hashing.
- Rate limiting on authentication endpoints.
- Secure cookies/token handling.
- CSRF protection where required.
- Input validation.
- Safe errors.
- Secret redaction in logs.
- Cross-user access prevention.

Do not weaken security to make tests pass.

### 6. Testing

Test:
1. Successful registration.
2. Invalid registration.
3. Duplicate email.
4. Successful login.
5. Incorrect password.
6. Unknown email.
7. Missing credentials.
8. Invalid and expired authentication.
9. Logout and invalidation.
10. Protected routes.
11. Cross-user access attempts.
12. Frontend authentication validation.

Use isolated test data and a test database.

### 7. Out-of-scope work

Do not implement BYOK, provider integrations, LangChain, LangGraph, AI agents, file uploads, media processing, study plans, assessments, full dashboard or deployment.

### 8. Documentation and reporting

Update `prompts/PROGRESS.md` and `prompts/CHANGELOG.md`. Update other documentation only when a verified implementation discrepancy requires it; report proposed architectural changes before making them.

Provide actual test results, endpoints, schemas, security measures, files changed and unresolved issues.

STOP. Wait for my explicit `PROCEED` before starting Phase 3.