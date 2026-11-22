# UNIPILOT AI — PHASE 3 CRITICAL BUG FIX: CHROME NOT OPENING & INFINITE CONNECTING STATE

## Current observed problems

I tested the newly implemented Dedicated Isolated Profile (Approach 4).

The following problems remain:

1. I click "Connect Google Account".
2. UniPilot changes to "Connecting".
3. The UI says a browser window has opened.
4. However, no separate Google Chrome window appears on my Windows desktop.
5. The UI remains stuck in "Waiting for authentication completion".
6. Backend terminal eventually displays:

`[nodemon] app crashed - waiting for file changes before starting...`

7. The terminal also shows repeated POST requests to `/api/v1/google-flow/verify` returning HTTP 200.

The previous implementation report incorrectly describes Phase 3 as fully resolved. Do not consider it resolved until the actual manual authentication flow works.

## Task 1 — Diagnose the backend crash

- Find the exact exception or unhandled rejection responsible for the backend crash.
- Inspect backend logs immediately before the crash.
- Inspect the native Python launcher and Node.js child-process handling.
- Check Python process exit codes, stderr, stdout, process lifecycle, and timeout handling.
- Check whether a failed browser launch can crash the entire Express server.
- Fix the actual root cause.

The Express server must remain operational if Chrome fails to launch.

## Task 2 — Diagnose why Chrome does not open

Inspect:

- `google_flow_native.py`
- `googleFlowAuth.service.js`
- `googleFlow.controller.js`
- `googleFlow.routes.js`
- The frontend Connect button and polling logic.

Verify:

1. Is the installed Chrome executable detected correctly?
2. Does the executable path actually exist?
3. Is the correct per-user profile path created?
4. Is the native Chrome process actually spawned?
5. Does the process exit immediately?
6. Is stdout/stderr captured?
7. Is the process launched with the correct Windows process options?
8. Is the browser opening behind another window or failing silently?
9. Is the backend waiting for a process that has already exited?

Do not assume Chrome launched just because the backend returned success.

## Task 3 — Fix the connection lifecycle

Implement a reliable state machine:

- disconnected
- launching_browser
- awaiting_manual_login
- verifying
- connected
- launch_failed
- authentication_failed
- expired

Requirements:

- Return an accurate result from the browser launcher.
- Show a clear error if Chrome cannot launch.
- Do not display "browser window opened" unless process creation is confirmed.
- Do not run infinite or overlapping verification requests.
- Stop polling after cancellation, failure, timeout, or successful verification.
- Allow retry after failure.
- Make cancellation terminate only the appropriate UniPilot-launched process.
- Do not crash the backend on any failed operation.

## Task 4 — Verify actual authentication

Do not treat any of these as proof of authentication:

- Chrome process exists.
- Profile directory exists.
- Cookie database exists.
- HTTP endpoint returns 200.
- Cookie names merely exist.

Use a reliable, legitimate verification method. Do not bypass Google security or automate CAPTCHA/2FA.

Also inspect whether the current SQLite cookie-reading approach is necessary and whether it exposes session credentials unnecessarily. Never log cookie values or expose them to the frontend.

## Task 5 — Test the complete workflow

Test these cases separately:

1. Chrome launches successfully.
2. Chrome executable is missing.
3. Profile directory cannot be created.
4. Browser process exits unexpectedly.
5. User has not logged in.
6. User completes manual Google login.
7. User cancels authentication.
8. Authentication times out.
9. Backend remains running after errors.
10. Disconnect works correctly.

Perform an actual visible Windows desktop test. Unit tests alone are insufficient.

## Strict restrictions

- No stealth plugins.
- No automation-detection bypasses.
- No personal Chrome profile access.
- No password collection.
- No CAPTCHA or 2FA bypass.
- No fake Connected state.
- No fake success responses.
- No Phase 4 image generation.

## Final report

Provide:

1. Exact root cause of Chrome not opening.
2. Exact root cause of the backend crash.
3. Files changed.
4. Actual browser process launch result.
5. Actual manual login result.
6. Backend and frontend test results.
7. Remaining blockers.

Do not claim Phase 3 is complete until I personally confirm that Chrome opens, I can manually sign in, and UniPilot verifies the connection correctly.

Stop after Phase 3. Do not start Phase 4.