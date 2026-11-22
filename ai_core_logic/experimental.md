# UNIPILOT AI — GOOGLE SEARCH AI MODE IMAGE GENERATION: WORKFLOW FEASIBILITY TEST ONLY

## Objective

I want to test an alternative browser automation workflow for image generation in UniPilot AI.

Instead of navigating directly to the Google Flow workspace, test image generation through:

**Google Chrome → Google Search → AI Mode → + → Create images → Enter prompt → Generate → Download image.**

I have personally tested this workflow manually. Google Search AI Mode displayed a generated image successfully for my prompt.

Your current task is ONLY to investigate and execute a controlled proof of concept.

**Do not modify the UniPilot UI, backend architecture, existing image-generation implementation, database models, APIs, or authentication workflows.**

## 1. Mandatory initial investigation

Before running anything:

1. Inspect the existing Google Flow automation implementation.
2. Identify the current Playwright Python scripts and browser launch configuration.
3. Identify how the dedicated Chrome profile is created and reused.
4. Identify how Google authentication is persisted.
5. Identify the current image-generation job lifecycle.
6. Identify why the existing automation launches Chrome with `--headless`.
7. Check whether authentication and image generation are trying to use the same Chrome profile simultaneously.
8. Identify the current browser process lifecycle and cleanup logic.

Do not assume the previous implementation is correct.

## 2. Test the alternative workflow

Create a temporary, isolated proof-of-concept script outside production application code.

Use the installed Playwright environment and launch a VISIBLE (headed) Chrome browser.

Use a persistent, dedicated UniPilot browser profile.

Important:
- Do not use my ordinary personal Chrome profiles.
- Do not delete or overwrite existing Chrome profiles.
- Do not launch two simultaneous browser instances using the same profile.
- If Chrome displays its profile chooser, pause and ask me to select the intended profile manually.
- Never automatically choose an arbitrary account.
- Do not collect or request my Google password.
- If Google requests login, CAPTCHA, or two-factor authentication, pause and let me complete it manually.
- Do not bypass security checks or use stealth/anti-detection techniques.

## 3. Execute this exact browser workflow

### Step 1 — Open Chrome

Launch headed Chrome using the dedicated persistent UniPilot profile.

Confirm:
- Chrome process successfully starts.
- Browser context remains alive.
- A page is available.
- Existing Google authentication is still valid.

If the profile chooser appears, ask me to select the correct account manually.

### Step 2 — Open Google Search

Navigate to Google Search.

Search for a simple query:

`hello`

Wait until the search results finish loading.

### Step 3 — Open AI Mode

Locate the actual AI Mode navigation option on the Google Search results page.

Click it.

Wait for the AI Mode interface to load.

Verify that the correct AI Mode interface is open. Do not assume that a normal Google search results page is AI Mode.

### Step 4 — Open Create images

Locate the message composer and its plus (+) button.

Click the plus button.

Wait for its menu to appear.

Locate and click the actual **Create images** option.

Wait for the image-generation composer to appear.

Do not use guessed coordinates or blindly click a fixed screen position.

Prefer accessible locators, visible text, roles, and DOM inspection.

If the UI differs from the expected interface, capture a screenshot and stop for investigation instead of clicking unrelated options.

### Step 5 — Enter the test prompt

Use this exact test prompt:

`Generate a photorealistic image of a red fox standing in a green forest during golden hour, cinematic lighting, highly detailed fur, natural composition.`

Enter the prompt into the correct image-generation input.

Verify that the input contains the exact prompt before submission.

Submit it.

### Step 6 — Wait for generation

Wait for the actual generated image.

Do not consider the request successful merely because:
- The prompt was submitted.
- A loading animation appeared.
- Google displayed a success message.
- An unrelated image appeared.

Verify that a newly generated image is actually visible.

Use appropriate waits rather than arbitrary short sleeps.

Set a reasonable timeout and capture diagnostic evidence if generation does not finish.

### Step 7 — Download the image

If generation succeeds:

1. Locate the generated image.
2. Find its actual download control.
3. Download the original generated image using the visible UI.
4. Save it to a temporary test directory.
5. Verify that the downloaded file exists and is non-empty.
6. Inspect its file signature/MIME type to confirm it is a valid image.
7. Capture a screenshot of the generated result.

Do not save a screenshot of the page as if it were the generated original image.

## 4. Critical browser automation requirements

Investigate and report:

- Does the browser remain alive throughout the workflow?
- Does the Google account remain authenticated?
- Does AI Mode load successfully?
- Does the plus menu open?
- Can Create images be selected reliably?
- Can the prompt be entered?
- Can image generation complete?
- Can the original image be downloaded?

Google Search and AI Mode interfaces may change. Use resilient locators and verify each transition.

Do not assume Google provides a stable automation interface or guaranteed access to every feature.

## 5. Evidence required

Capture screenshots at these stages:

1. Chrome successfully launched.
2. Google Search results loaded.
3. AI Mode opened.
4. Create images mode opened.
5. Prompt entered.
6. Generated image visible.
7. Downloaded image verified.

Also record:
- Browser executable and Playwright version.
- Browser launch arguments.
- Actual browser URL at each stage.
- Locator used for each important interaction.
- Exact exception and stack trace if a stage fails.
- Downloaded image path, file size and MIME type if successful.

Redact personal information from screenshots and logs.

## 6. Strict scope restrictions

DO NOT:

- Change the existing UniPilot Image Studio UI.
- Change frontend components or CSS.
- Change existing backend APIs.
- Replace Google Flow automation.
- Modify Google Flow authentication.
- Modify API-key persistence.
- Modify MongoDB schemas.
- Modify existing production automation scripts.
- Delete existing sessions or browser profiles.
- Start Phase 5.
- Claim that generation succeeded without a verified downloaded image.

All experiments must be isolated from the production application.

## 7. Final report

Create a report named:

`GOOGLE_AI_MODE_FEASIBILITY_REPORT.md`

Include:

1. Existing automation architecture findings.
2. Exact browser launch findings.
3. Step-by-step workflow results.
4. Which steps succeeded and failed.
5. Screenshots and evidence locations.
6. Exact root cause of any failure, if established.
7. Whether this approach is technically feasible.
8. Whether the workflow can reliably support UniPilot.
9. Security and authentication considerations.
10. Recommendation: retain Google Flow, adopt Google Search AI Mode, or investigate a direct image-generation API.

If the workflow succeeds, provide the verified downloaded image and its exact file path.

If it fails, clearly identify the last successful step and the first failing step.

**STOP after the feasibility report. Do not integrate this workflow into UniPilot until I explicitly approve it.**