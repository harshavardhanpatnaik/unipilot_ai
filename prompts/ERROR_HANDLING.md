# UniPilot AI – Error Handling and Recovery Strategy

Act as a senior backend reliability engineer.

Create ERROR_HANDLING.md.

Read PROJECT.md, REQUIREMENTS.md, ARCHITECTURE.md, API_DOCUMENTATION.md, SECURITY.md, AI_AGENT_DESIGN.md and IMPLEMENTATION_RULES.md.

## 1. Error Handling Principles

- Consistent error responses.
- Clear user-facing messages.
- Detailed but safe internal diagnostics.
- Centralized backend error handling.
- No secret leakage.
- No silent failures.
- Recover gracefully when possible.

## 2. Authentication Errors

Document:
- Invalid credentials.
- Expired sessions.
- Missing authentication.
- Unauthorized access.
- Account restrictions.

## 3. BYOK Errors

Document:
- API configuration missing.
- Invalid API key.
- Unsupported provider.
- Unsupported model.
- Provider connection failure.
- Quota exceeded.
- Rate limit.
- Provider timeout.
- Provider service unavailable.

The system must clearly distinguish configuration errors from provider failures.

Never fall back to a developer-owned shared key.

Never reveal the API key in an error response.

## 4. File Processing Errors

Document:
- Unsupported file type.
- File too large.
- Corrupt PDF.
- Empty PDF extraction.
- Corrupt presentation.
- Unsupported audio format.
- Failed transcription.
- Video processing failure.
- Storage failure.

Include safe retry behaviour.

## 5. AI Workflow Errors

Document:
- Invalid model output.
- Structured output validation failure.
- Context too large.
- Empty extracted content.
- Workflow node failure.
- Tool execution failure.
- Partial generation.
- Interrupted processing.

Define retry limits and safe recovery behaviour.

## 6. Database Errors

Document:
- Connection failure.
- Duplicate records.
- Validation errors.
- Missing records.
- Unauthorized record access.
- Transaction or consistency failures where applicable.

## 7. Frontend Error States

Define:
- Loading.
- Success.
- Warning.
- Empty.
- Failed.
- Retry available.
- Configuration required.

Use clear and helpful messages.

## 8. Logging

Never log:
- Passwords.
- API keys.
- Authentication tokens.
- Encryption secrets.
- Sensitive uploaded document contents.

Use safe diagnostic metadata and request IDs.

## 9. Recovery Strategy

Explain:
- Retry rules.
- Timeout handling.
- Partial failure handling.
- Temporary file cleanup.
- Safe job status updates.
- User notification.

## 10. Error Code Convention

Define consistent error codes with:
- Code.
- Description.
- HTTP status.
- User-facing message.
- Recovery action.

Create only ERROR_HANDLING.md. Do not implement error-handling code.