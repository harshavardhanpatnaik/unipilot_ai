# UNIPILOT AI — CRITICAL PHASE 4 FIX: GOOGLE FLOW IMAGE GENERATION AUTOMATION + IMAGE STUDIO UI READABILITY

The current Google Flow connection is showing CONNECTED, and the BYOK persistence fixes have been implemented.

However, actual image generation is failing.

This is the exact error displayed in the Image Studio execution logs:

`Prompt input textarea not found in Google Flow workspace.`

The application creates an ImageJob and launches the Google Flow automation, but it fails when trying to locate and submit the image prompt.

I suspect the current browser automation is not correctly handling the dynamic Google Flow interface, including onboarding dialogs, prompt editors, model selection menus, image/video mode, aspect ratio selection, and other interactive controls.

This is a hypothesis, not a confirmed root cause. Investigate the actual failure before changing selectors or implementing workarounds.

There is also a serious frontend readability issue: several headings, descriptions, labels, and status texts in Image Studio have very low contrast and are difficult to read.

Fix both problems.

---

# PART 1 — INVESTIGATE THE ACTUAL AUTOMATION FAILURE

Inspect the complete image generation lifecycle:

ImageGenerationPage.jsx
→ imageJob API
→ imageJob controller
→ image generation service
→ Google Flow automation worker
→ native Chrome profile
→ Google Flow workspace
→ prompt submission
→ generation completion
→ image download
→ image storage
→ frontend gallery.

Find the exact code that generates:

`Prompt input textarea not found in Google Flow workspace.`

Determine:

1. Which automation library is being used?
2. Is the browser controlled through Playwright, CDP, native Windows UI automation, or another mechanism?
3. Is the automation connected to the correct Chrome window and dedicated user profile?
4. Does it inspect the current page DOM?
5. Does it assume the prompt editor is a textarea?
6. Does it fail when Google Flow displays an onboarding dialog?
7. Does it fail because the prompt editor is rendered only after a workspace is initialized?
8. Does it select the wrong browser tab or page?
9. Does it fail because the prompt editor is a contenteditable element?
10. Does it use outdated selectors?

Do not guess.

Capture actual DOM/accessibility information from the signed-in Google Flow workspace using the supported browser-control approach.

Do not access personal Chrome profiles.

Do not bypass Google authentication, CAPTCHA, or security checks.

---

# PART 2 — HANDLE GOOGLE FLOW UI STATES ROBUSTLY

The automation must support the following sequence.

## Step 1: Open Google Flow

Navigate to the verified official Google Flow website using the dedicated isolated profile.

Verify that the expected signed-in account and workspace are available.

If an onboarding dialog such as "Introducing Omni" appears, detect it and wait for the user or dismiss it through its normal visible UI action where appropriate.

Do not assume the dialog always appears.

Do not blindly click fixed screen coordinates.

## Step 2: Initialize a project

If Google Flow requires a new project:

- Detect the New project action.
- Create a project.
- Wait until the workspace is fully loaded.
- Verify that the prompt editor is available.

Do not create unnecessary projects for every generation if the existing workspace can be reused.

## Step 3: Select image mode

Ensure that the application selects IMAGE mode rather than VIDEO mode.

Verify the active mode before proceeding.

## Step 4: Disable Agent mode

The user explicitly wants Agent mode OFF.

If Agent mode is enabled, turn it off through the normal interface and verify the resulting state.

Do not confuse the Agent control with the model selector.

## Step 5: Select model

Support these three options:

- Nano Banana Pro
- Nano Banana 2 Lite
- Nano Banana 2.1

Use the exact model requested by the user.

Open the model menu, identify the correct visible option, select it, close the menu, and verify the selected model.

Do not accidentally select a similarly named menu item.

## Step 6: Select aspect ratio

Support:

- 16:9
- 4:3
- 1:1
- 3:4
- 9:16

Select the requested ratio and verify it before submission.

## Step 7: Select generation count

Support x1, x2, x3 and x4 where available.

If a requested option is unavailable, report that honestly instead of silently selecting another option.

## Step 8: Locate the prompt editor

THIS IS THE CURRENT FAILURE POINT.

Do not assume the editor is a textarea.

Inspect the live Google Flow workspace and identify the actual interactive prompt element.

It may be a textarea, input, contenteditable element, or another accessible editor.

Use reliable selectors based on observed DOM structure and accessibility information.

Requirements:

- Identify visible and enabled elements.
- Ensure the editor belongs to the current workspace.
- Avoid matching hidden editors.
- Avoid matching unrelated search inputs.
- Avoid matching textareas from other panels.
- Verify that the prompt was entered correctly.
- Verify that the submit action is enabled.

Use appropriate waits for dynamic rendering.

Avoid arbitrary fixed sleep durations wherever possible.

If the prompt editor cannot be found, capture useful diagnostic information and return a specific error.

Do not endlessly retry the same failed selector.

## Step 9: Submit prompt

Enter the exact user-provided prompt.

Click the genuine image generation action.

Verify that the generation request was accepted.

Do not mark the job as generating simply because a button was clicked.

---

# PART 3 — GENERATION COMPLETION AND IMAGE DELIVERY

After submitting the prompt:

1. Monitor the actual Google Flow generation state.
2. Detect loading and generation progress.
3. Detect success or failure.
4. Identify the generated image.
5. Download the genuine generated image using the supported UI or browser download mechanism.
6. Validate that the downloaded file exists and is a valid image.
7. Verify image MIME type and file signature.
8. Save it to the application's appropriate user-specific storage location.
9. Update the ImageJob record with the correct status and image path.
10. Display the generated image in the UniPilot Image Studio gallery.

Important:

- Never mark a job COMPLETED without a real image file.
- Never display a placeholder as a generated image.
- Never use Unsplash or unrelated external images as substitutes.
- Never store a temporary or expired browser URL as the permanent image path.
- Never claim successful generation when the worker failed.
- Ensure multiple generated images are handled correctly when x2, x3 or x4 is selected.
- Preserve user/tenant isolation.

If Google Flow changes its UI or the generation process cannot be completed, return a meaningful error and retain useful execution logs.

---

# PART 4 — FIX IMAGE STUDIO TYPOGRAPHY AND CONTRAST

The current Image Studio is difficult to read.

From the supplied screenshots:

- Main headings appear almost white on a light background.
- Several subtitles are too faint.
- Labels and model descriptions have insufficient contrast.
- Execution log text is too small.
- Progress status text is difficult to distinguish.
- Some dark cards have inconsistent text colors.

Review the entire Image Studio page, including:

1. Page title and subtitle.
2. Image Prompt heading.
3. Prompt textarea.
4. Character counter and helper text.
5. Model selector cards.
6. Aspect ratio selector.
7. Generation count controls.
8. Generate Image button.
9. Lifecycle Monitor.
10. Job details.
11. Progress pipeline.
12. Execution logs.
13. Error messages and retry controls.
14. Generated Gallery.
15. Image cards and metadata.

## Required visual direction

Follow the existing UniPilot AI brand:

- Cobalt Blue
- Tangerine
- Cloud White
- Manrope for headings
- Inter for body text
- JetBrains Mono for execution logs and technical metadata

Improve readability while preserving the existing design system.

Suggested typography:

- Page title: 28–32px, semibold.
- Section headings: 18–20px, semibold.
- Main body: 14–16px.
- Labels: 13–14px, medium.
- Helper text: 13px with sufficient contrast.
- Execution logs: 13–14px, JetBrains Mono.
- Buttons: 14–15px, semibold.

Use appropriate text colors:

- Main text on Cloud White: dark navy/ink.
- Secondary text on Cloud White: readable slate.
- Main text on dark cards: white or near-white.
- Secondary text on dark cards: readable light slate.
- Accent: Tangerine.
- Selected states: clear Cobalt/Tangerine contrast.

Do not use pale blue text on dark backgrounds when it becomes difficult to read.

Do not use white text on white backgrounds.

Do not reduce contrast to achieve a decorative appearance.

Keep consistent spacing, clear selected states, accessible focus indicators, and responsive layouts.

Do not redesign unrelated application pages.

---

# PART 5 — FIX THE IMAGE JOB LIFECYCLE

The current gallery contains failed jobs, and the execution log shows the prompt editor detection error.

Review job transitions:

PREPARING
→ OPENING FLOW
→ CONFIGURING
→ SUBMITTING PROMPT
→ GENERATING
→ DOWNLOADING
→ SAVING
→ COMPLETED

Failure at any step must transition to FAILED with an accurate error code and user-readable message.

Retry must:
- Reuse the correct prompt and settings.
- Create a new attempt or safely reset the existing job according to the current data model.
- Avoid duplicate generation submissions.
- Preserve previous completed images.

Ensure the frontend polls or receives job updates correctly.

Do not leave jobs permanently stuck in PREPARING or GENERATING.

---

# PART 6 — TESTING

Create tests for:

1. Google Flow workspace initialization.
2. Onboarding dialog handling.
3. Image mode selection.
4. Agent mode disabled.
5. Each supported model.
6. Each supported aspect ratio.
7. Generation count.
8. Prompt editor detection.
9. Prompt entry verification.
10. Submission success.
11. Generation completion.
12. Download validation.
13. Image persistence.
14. Gallery rendering.
15. Failure handling.
16. Retry handling.
17. Multi-user isolation.

Use mocks for unit tests.

For live browser testing, use the user's dedicated isolated Chrome profile and the normal authenticated session.

Do not claim live generation success based only on mocked tests.

Perform at least one genuine end-to-end image generation if the current Google Flow account and interface allow it.

Capture evidence of the generated image and successful ImageJob completion.

---

# PART 7 — STRICT SCOPE AND FINAL REPORT

Do not modify BYOK persistence or Google Flow authentication unnecessarily. Those were addressed in the previous task.

Do not begin Phase 5.

Do not silently introduce unsupported Google Flow APIs.

Do not use stealth plugins, automation evasion, or authentication bypasses.

Inspect existing architecture before adding dependencies or replacing the automation implementation.

Create `PHASE_4_IMAGE_GENERATION_FIX_REPORT.md` containing:

- Exact root cause of prompt editor detection failure.
- Actual observed Google Flow editor element and detection strategy.
- Model selection verification.
- Aspect ratio verification.
- Agent mode verification.
- Prompt submission evidence.
- Actual generation result.
- Download and storage verification.
- Image Studio UI changes.
- Exact test results.
- Remaining blockers.

## Final acceptance criteria

Phase 4 is not complete until:

- A real user prompt is entered into Google Flow.
- The selected model is correct.
- The selected aspect ratio is correct.
- Agent mode is OFF.
- Google Flow accepts the image generation request.
- A genuine generated image is downloaded.
- The image is saved and displayed in UniPilot.
- The job is marked COMPLETED only after successful image delivery.
- Image Studio text is readable throughout the page.
- Existing BYOK and Google Flow authentication functionality remains intact.

If live generation fails, clearly report the exact blocker. Do not fabricate successful results.

After implementation and verification, STOP and wait for explicit approval.