# PHASE 04 – BRING YOUR OWN KEY (BYOK) INTEGRATION
## Roadmap mapping: Phase 6

Act as a senior backend and AI-integration security engineer.

### 1. Mandatory documentation reading

Read all 21 documentation files inside `prompts/` completely:
`PROJECT.md`, `REQUIREMENTS.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `DESIGN_SYSTEM.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DATABASE_SCHEMA.md`, `AI_AGENT_DESIGN.md`, `FOLDER_STRUCTURE.md`, `DEVELOPMENT_ROADMAP.md`, `IMPLEMENTATION_RULES.md`, `AGENT_WORKFLOW.md`, `PHASE_EXECUTION_TEMPLATE.md`, `ERROR_HANDLING.md`, `ENVIRONMENT_SETUP.md`, `TEST_PLAN.md`, `PROGRESS.md`, `CHANGELOG.md`, `README.md`.

Also inspect `.env.example`, `.gitignore`, the current application and `phase_prompts/PHASE_04_BYOK_INTEGRATION.md`.

Read the actual contents. Verify Phases 1–3 are complete. Never skip documentation.

### 2. Objective

Implement mandatory per-user Bring Your Own Key configuration.

Every student must configure their own LLM provider, model and API key. Both AI workspaces must eventually use the authenticated user's own configuration.

### 3. Provider support

Implement the providers specified in project documentation, including:
- OpenRouter.
- Google Gemini.
- Groq.
- Other compatible providers only if explicitly documented.

Use provider adapters behind a common interface. Keep provider-specific logic isolated.

Support model selection and validation using provider-supported model identifiers. Do not invent model IDs.

### 4. Backend implementation

Implement:
- Authenticated provider configuration endpoints.
- Create/update/delete provider configuration.
- List configured providers without returning secrets.
- Provider/model selection.
- API-key validation or connection test.
- Safe provider error normalization.
- Configuration ownership checks.
- Provider adapter abstraction.

Every AI request must resolve the configuration using the authenticated user's identity. Never accept a user ID in a request body as authority for which key to use.

### 5. Secret security

This is mandatory:

- Encrypt API keys at rest using a secure server-side encryption mechanism.
- Use an encryption key supplied through backend environment configuration.
- Never return plaintext API keys to the frontend.
- Never log API keys.
- Never expose keys in error messages.
- Never store keys in localStorage or sessionStorage.
- Never put keys in URLs.
- Never use developer-owned shared LLM credentials.
- Never silently fall back to another user's key or a shared key.
- If no valid configuration exists, return a clear configuration-required error.

Use `.env.example` only for placeholder configuration names, never real secrets.

### 6. Frontend implementation

Build a provider settings interface:
- Provider selection.
- Model selection.
- Secure API-key entry.
- Save/update/delete configuration.
- Test connection.
- Configuration status.
- Safe error messages.

Do not display previously stored keys. Use masked status indicators rather than retrieving the secret.

### 7. Provider request lifecycle

Implement and verify this flow:

Authenticated request → identify authenticated user → load that user's provider configuration → decrypt key server-side → initialize selected provider adapter → execute request → normalize response/error → discard temporary secret references safely.

The same infrastructure must later be reusable by both AI agents.

### 8. Testing

Test:
- User A can configure their own provider.
- User B cannot read or modify User A's configuration.
- Plaintext keys are never returned.
- Keys are encrypted in persistent storage.
- Missing configuration produces a clear error.
- Invalid key produces a safe error.
- Unsupported provider/model is rejected.
- Provider connection test works when valid credentials are supplied.
- No shared fallback exists.
- Secrets do not appear in logs.

### 9. Scope restrictions

Do not build the complete AI agents or their workflows yet. Do not create shared developer API keys, mock successful provider responses or claim provider connectivity without a real test.

### 10. Documentation and stop

Update `prompts/PROGRESS.md` and `prompts/CHANGELOG.md`. Update API/security documentation if implementation requires verified corrections.

Report supported providers, endpoints, encryption method, tests and limitations.

STOP and wait for explicit `PROCEED`.