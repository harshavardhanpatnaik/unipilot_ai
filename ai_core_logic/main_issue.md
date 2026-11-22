# CRITICAL FIX — PERSISTENT BYOK API KEY AND GOOGLE FLOW LOGIN ACROSS APPLICATION RESTARTS

The primary issue I am reporting is NOT simply image generation failure.

I have already completed the initial setup:
1. Logged into UniPilot AI.
2. Entered and saved my OpenRouter API key in Settings.
3. Connected my Google account to Google Flow using the dedicated isolated Chrome profile.
4. Both integrations appeared configured/connected.

However, when I stop the UniPilot application and start it again, then log in:

- OpenRouter API key is missing, and the application asks me to paste it again.
- Google Flow requires me to connect/sign in again.

THIS IS THE MAIN BUG THAT MUST BE FIXED FIRST.

## Expected behaviour

First-time setup should require the user to enter the API key and connect Google Flow.

After successful setup, the credentials and sessions must persist across:
- Frontend restart.
- Backend restart.
- Complete application shutdown and restart.
- User logout and login.
- Browser tab close and reopen.
- Computer restart, provided the stored session remains valid.

On subsequent logins, the application must load the existing configuration automatically.

The user should NOT need to paste the OpenRouter key again or repeat Google Flow authentication unless the credential is explicitly deleted, revoked, expired or invalidated.

## A. Investigate OpenRouter BYOK persistence

Trace the entire credential lifecycle:

Settings UI
→ API request
→ authentication middleware
→ credential controller
→ encryption service
→ MongoDB model
→ database persistence
→ retrieval after login
→ frontend configuration state.

Verify:

1. Is the key actually saved in MongoDB?
2. Is it associated with the correct authenticated user ID?
3. Is the MongoDB database name and connection URI stable across restarts?
4. Does backend startup connect to the same database?
5. Is the credential record accidentally deleted during startup?
6. Does the frontend incorrectly reset provider configuration on login?
7. Does the frontend call the correct credential retrieval endpoint?
8. Does the API return a configured status without exposing the actual key?
9. Is the encryption master key stable across restarts?
10. Is the saved credential accidentally overwritten with an empty value?

Inspect all relevant code before modifying it.

## B. Verify Google Flow session persistence

Trace:

Connect Google Flow
→ native Chrome launcher
→ dedicated profile directory
→ Google authentication
→ session verification
→ persisted session record
→ subsequent backend startup
→ subsequent user login
→ session re-verification.

The isolated Chrome profile must remain in its persistent location.

Do not delete the profile during:
- Backend shutdown.
- Backend restart.
- Frontend restart.
- User logout.
- Ordinary application startup.

Only an explicit Disconnect Google Account action should revoke and delete that user's dedicated profile and stored session data.

Do not require a new Google sign-in simply because a backend process restarted.

Do not treat the existence of a profile directory as proof of a valid session. Re-verify the session safely.

If the session has genuinely expired, request reconnection and explain why.

## C. Investigate database and environment persistence

Check:
- MongoDB URI.
- Database name.
- User IDs.
- Credential collection/model.
- Google Flow session collection/model.
- Encryption master key.
- `.env` loading order.
- Environment configuration in development scripts.
- Backend startup and shutdown hooks.
- Any startup cleanup or reset scripts.

Make sure application restarts do not create a new empty database or switch to a different database.

Never change the encryption master key automatically.

Never overwrite existing encrypted credentials with blank data.

## D. Reproduce the exact bug

Perform a controlled test using the existing test account and existing integrations.

TEST 1:
- Log in.
- Confirm OpenRouter is configured.
- Confirm Google Flow is connected.
- Record non-secret database metadata.

TEST 2:
- Stop the backend.
- Start it again using the normal development command.
- Log in again.
- Check both integrations.

TEST 3:
- Stop the frontend and backend.
- Restart both.
- Log in again.
- Check both integrations.

TEST 4:
- Log out.
- Log back in.
- Check both integrations.

TEST 5:
- If practical, restart the computer and repeat the check.

For every test, record:
- Database name.
- User ID.
- Credential record existence.
- Google Flow session record existence.
- Google Flow profile directory existence.
- Configuration status.
- Session verification result.

Do not print API keys, decrypted credentials, Google cookies or session tokens.

## E. Expected Settings UI

After every successful login:

AI Model Keys (BYOK):
- OpenRouter should show CONFIGURED.
- Existing model selection should be retained.
- Show a masked credential indicator.
- Do not require another paste operation.

Google Flow:
- Show CONNECTED if the isolated profile session is still valid.
- Show the correct connected account if reliably available.
- Show DISCONNECTED only if verification genuinely fails.
- Provide a Reconnect action only when necessary.

## F. Security

- Preserve AES-256-GCM encryption.
- Keep all credentials server-side.
- Keep user-specific records isolated.
- Never expose secrets in API responses.
- Never store API keys in browser localStorage or sessionStorage.
- Do not read or copy the user's personal Chrome profile.
- Do not bypass Google security protections.
- Do not delete valid credentials during ordinary startup or logout.

## G. After fixing persistence

Only after both integrations persist correctly:
1. Fix the Image Studio Google Flow status mismatch.
2. Investigate image generation.
3. Test one genuine image-generation request.

Do not mix a credential-persistence failure with a Google Flow automation failure.

## H. Final report

Create `PERSISTENCE_FIX_REPORT.md`.

Include:
- Root cause of OpenRouter credential loss.
- Root cause of Google Flow session loss.
- Exact files changed.
- Database persistence evidence.
- Encryption-key stability evidence.
- Results after backend restart.
- Results after full application restart.
- Results after logout/login.
- Any remaining limitations.

Do not claim that persistence is fixed unless all relevant tests pass.

Do not start Phase 5.