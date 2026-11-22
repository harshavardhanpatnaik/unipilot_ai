# UniPilot AI – Security Requirements and Implementation Policy

Act as a senior application security architect.

Create a comprehensive `SECURITY.md` for UniPilot AI.

Security is a mandatory architectural requirement, especially because students provide their own LLM API keys.

## 1. Authentication Security

Document:
- Secure signup and login.
- Password hashing using a modern password-hashing algorithm.
- Session or token management.
- Secure logout.
- Authentication middleware.
- Protected API routes.
- Session expiration.
- Brute-force protection.
- Account-level access controls.

Never store plaintext passwords.

## 2. BYOK – API Key Security (Critical)

Every student provides their own API key.

The system must securely store and use each student's credentials.

Mandatory rules:

1. API keys must be encrypted before persistent storage.
2. Use authenticated encryption such as AES-256-GCM or an appropriately maintained equivalent.
3. Keep the encryption master key outside the database.
4. Load encryption secrets through secure environment configuration or a suitable secret manager.
5. Never hardcode encryption keys.
6. Never return actual API keys to the frontend after saving.
7. Never store API keys in browser localStorage or sessionStorage.
8. Never print API keys in console output or server logs.
9. Never include API keys in error messages.
10. Never share credentials between student accounts.
11. Never use a developer-owned shared fallback key.
12. Restrict key access to the backend provider-integration service.

## 3. BYOK Request Isolation

Document the secure request lifecycle:

1. Authenticate the student.
2. Obtain the authenticated user identity from trusted server-side authentication context.
3. Load that user's provider configuration.
4. Verify ownership.
5. Decrypt the key only when required for the provider request.
6. Initialize the selected provider/model.
7. Execute the AI workflow.
8. Remove or release sensitive key references when no longer required.
9. Return the generated result without exposing credentials.

Never trust a user ID supplied in a request body to decide which student's credentials to use.

## 4. Provider Security

Document:
- API key validation.
- Provider/model compatibility.
- Secure outbound HTTPS requests.
- Provider timeouts.
- Error handling.
- Rate limits.
- Quota errors.
- Key replacement and revocation.
- Provider connection testing.

Do not claim a connection is successful without receiving a successful provider response.

## 5. User Data Isolation

Students must only access their own:
- Uploaded files.
- Study plans.
- Subjects.
- Learning sessions.
- Generated notes.
- Quiz results.
- API configurations.
- Progress records.

Every database query and file access operation must enforce ownership.

## 6. File Upload Security

Document:
- Allowed MIME types.
- File extension validation.
- Configurable file size limits.
- File content validation.
- Safe filenames.
- Storage isolation.
- Unauthorized file access prevention.
- Malware scanning where available.
- Processing timeouts.
- Cleanup of temporary files.

Treat uploaded documents as untrusted data.

## 7. AI and Prompt Security

Document:
- Prompt injection risks.
- Malicious instructions embedded in uploaded documents.
- Untrusted source content handling.
- Output validation.
- Tool permission boundaries.
- Restricted tool execution.
- Sensitive information protection.

Uploaded material must be treated as data, not trusted system instructions.

AI-generated output must not be treated as verified fact without appropriate source support.

## 8. API Security

Include:
- Request validation.
- Authorization.
- Rate limiting.
- CORS restrictions.
- CSRF protection where applicable.
- Secure HTTP headers.
- Input sanitization.
- Safe error handling.
- Dependency vulnerability management.

## 9. Logging and Monitoring

Logs must never contain:
- Raw API keys.
- Passwords.
- Authentication tokens.
- Encryption keys.
- Sensitive uploaded document contents.

Use request IDs and safe diagnostic messages.

## 10. Secrets and Environment Variables

Define rules for:
- `.env`.
- `.env.example`.
- `.gitignore`.
- Production secrets.
- Encryption master keys.
- Database credentials.
- Provider credentials.

Never commit real secrets to Git.

## 11. Privacy and Data Retention

Document:
- User data ownership.
- Uploaded file retention.
- User-requested deletion.
- Temporary file cleanup.
- Account deletion implications.
- Provider data-sharing considerations.

Clearly explain that user-provided provider keys may be used to send requests to the selected external provider.

## 12. Security Testing

Define security test cases for:
- Unauthorized access.
- Cross-user data access.
- API key exposure.
- Invalid authentication.
- Malicious uploads.
- Prompt injection.
- Rate-limit enforcement.
- Secret leakage in logs.

## 13. Security Completion Checklist

Provide a practical checklist that must be satisfied before deployment.

Do not claim security certification or absolute security.

## 14. Google Flow Authentication & Session Security (Phase 3)

The Google Flow manual authentication integration enforces strict non-negotiable security guarantees:

1. **Zero Google Password Storage or Automation**: UniPilot never asks for, automates, captures, or stores the student's Google password.
2. **Visible Human-Controlled Verification**: Browser automation is strictly headed and visible on the student's Windows desktop (`google_flow_auth.py`), allowing the student to complete sign-in, Two-Step Verification (2FA), passkeys, and CAPTCHAs manually.
3. **No Stealth or Anti-Detection Bypasses**: The application uses official, unmodified Playwright browser launches without fingerprint spoofing or stealth patches.
4. **AES-256-GCM Session Encryption at Rest**: Captured browser storage state (cookies and origin storage) is serialized and encrypted at rest with AES-256-GCM using unique 96-bit random IVs and 128-bit authentication tags.
5. **Strict Multi-Tenant Isolation**: The `GoogleFlowSession` collection enforces a unique index on `userId` (`req.user._id`). User A cannot access, verify, or disconnect User B's session.
6. **Zero Credential Exposure**: Plaintext cookies, session tokens, and encrypted payloads are marked `select: false` and are never returned across API endpoints or rendered in the frontend.
7. **Instant Session Revocation**: Disconnecting the account wipes the encrypted payload, IV, and auth tag from persistent storage immediately.

Create only `SECURITY.md`. Do not implement application code.