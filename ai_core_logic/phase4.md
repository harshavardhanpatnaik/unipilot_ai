# UNIPILOT AI — PHASE 4: GOOGLE FLOW IMAGE GENERATION AUTOMATION & RESULT DELIVERY

## 1. PROJECT CONTEXT

Project: UniPilot AI

Architecture:
- React + Vite frontend
- Node.js + Express backend
- MongoDB + Mongoose
- Existing LangChain.js / LangGraph.js AI architecture
- Existing authentication and tenant isolation
- Existing Google Flow Phase 3 authentication
- Existing ImageJob model
- Existing image intent detector and visual prompt enhancer

Phase 3 has implemented a Dedicated Isolated Chrome Profile for Google Flow authentication.

Before implementation, inspect the existing codebase, Phase 3 implementation report, ImageJob model, image intent detector, visual prompt enhancer, authentication service, and existing image-generation workflows.

Do not assume Phase 3 works merely because its report says so. Verify the current implementation and session availability.

## 2. PHASE 4 OBJECTIVE

Implement an end-to-end Google Flow image generation workflow inside UniPilot AI.

The student should be able to:

1. Enter an image-generation prompt in UniPilot.
2. Select Image generation mode.
3. Select a Google Flow image model.
4. Select an aspect ratio.
5. Select the number of images, if supported.
6. Submit the generation request.
7. Allow UniPilot to perform the supported Google Flow workflow.
8. Download the actual generated image.
9. Save the image securely.
10. Display the generated image inside UniPilot.

The student must not need to manually operate the Google Flow interface for each generation request.

## 3. EXACT GOOGLE FLOW WORKFLOW TO INVESTIGATE

Use the supplied screenshots as the UI reference.

The expected workflow is:

### Step 1 — Open authenticated Google Flow

- Use the existing Phase 3 dedicated isolated Chrome profile.
- Reuse the authenticated session belonging to the current UniPilot user.
- Do not use the user's personal Chrome profile.
- Verify that the session is valid before starting a job.
- If authentication has expired, stop and request manual reconnection.

### Step 2 — Initialize a new project

- Navigate to Google Flow.
- Identify whether a project is already open.
- If the New Project option is displayed, click it.
- If an introductory popup such as "Introducing Omni" appears, click "Get started".
- Wait until the project workspace is ready.

Do not repeatedly create unnecessary projects if a usable project already exists.

### Step 3 — Configure image mode

In the Google Flow workspace:

- Locate the Agent option.
- Turn Agent mode OFF.
- Select Image mode.
- Do not select Video mode.

The UI may change. Inspect the actual page state before interacting.

### Step 4 — Select image model

The supplied screenshots currently show these options:

- Nano Banana Pro
- Nano Banana 2 Lite
- Nano Banana 2.1

Treat these as observed UI options, not guaranteed permanent options.

Inspect the live model selector and retrieve available choices dynamically where possible.

Requirements:
- Provide a model selector in UniPilot.
- Use the selected model when configuring Google Flow.
- Do not silently substitute another model.
- Show a clear error if the selected model is unavailable.

### Step 5 — Select aspect ratio

The supplied screenshots show:

- 16:9
- 4:3
- 1:1
- 3:4
- 9:16

Provide the same choices in UniPilot.

The selected ratio must be applied to Google Flow before generation.

Do not assume the displayed aspect ratio was successfully selected. Verify the resulting UI state.

### Step 6 — Select image count

The screenshots show generation count options:

- x1
- x2
- x3
- x4

Inspect whether these options are available for the selected model and account.

Expose supported options in UniPilot.

Do not promise an unsupported image count.

### Step 7 — Enter image prompt

- Take the final prompt from the UniPilot image-generation interface.
- Preserve the full prompt.
- Do not truncate or silently rewrite it.
- Use the existing visual prompt enhancer only if the existing workflow requires it.
- Allow the student to review the final prompt before generation.

### Step 8 — Generate image

- Submit the prompt through the supported Google Flow interface.
- Wait for the actual generation result.
- Detect success, failure, timeout, and account restrictions.
- Do not report success merely because the Generate button was clicked.

### Step 9 — Download generated image

After generation:

- Identify the actual generated image.
- Use the supported download mechanism.
- Verify the downloaded file is valid.
- Verify the image is not an empty or incomplete file.
- Validate file type and size.
- Associate the image with the correct ImageJob and user.

Do not use an unrelated image, placeholder, or Unsplash image.

### Step 10 — Display image in UniPilot

- Save the image using the existing storage architecture.
- Return its authenticated, user-authorized resource URL.
- Display the actual generated image in the UniPilot conversation/workspace.
- Support opening and downloading the result.
- Show generation model, aspect ratio, prompt, and generation status where appropriate.

## 4. UNIPILOT FRONTEND EXPERIENCE

Create a polished image-generation interface consistent with the existing UniPilot design system.

Include:

### Prompt area
- Large prompt input.
- Generate button.
- Clear prompt action.
- Character count if appropriate.

### Generation settings
- Mode: Image.
- Agent: OFF for image generation.
- Model selector.
- Aspect ratio selector.
- Number of images selector.

### Model options
Populate the options from verified supported Google Flow choices.

### Aspect ratio options
16:9, 4:3, 1:1, 3:4, 9:16.

### Generation states
- Ready
- Preparing
- Opening Flow
- Configuring
- Submitting prompt
- Generating
- Downloading
- Saving result
- Completed
- Failed
- Cancelled

Show meaningful progress messages.

Do not use a fake percentage when actual progress is unavailable.

### Results
- Display generated images.
- Allow opening the full-resolution image.
- Provide download functionality.
- Show retry when generation fails.
- Preserve previous successful results.

## 5. BACKEND ARCHITECTURE

Inspect and reuse the existing ImageJob model.

Implement or extend the following logical services:

- googleFlowAutomation.service.js
- googleFlowProject.service.js
- googleFlowImageGeneration.service.js
- googleFlowDownload.service.js
- imageStorage.service.js

Use existing naming conventions if equivalent services already exist.

Separate responsibilities:

A. Browser lifecycle
B. Google Flow project initialization
C. Generation configuration
D. Prompt submission
E. Result detection
F. Image download
G. Secure storage
H. Job status updates

Do not put all automation logic in one large controller.

## 6. JOB PROCESSING

Image generation must not block the Express request lifecycle.

Use the existing worker architecture if present. Otherwise, design a controlled job-processing mechanism consistent with the current project.

Requirements:

- Create a persistent ImageJob.
- Associate it with the authenticated user.
- Track job status.
- Support retries safely.
- Prevent duplicate generation from repeated button clicks.
- Handle browser crashes.
- Handle timeouts.
- Handle expired sessions.
- Handle failed downloads.
- Clean up temporary files.
- Do not lose successful generated images if the frontend refreshes.

The frontend should be able to retrieve job status and results after a page reload.

## 7. SECURITY AND MULTI-TENANT ISOLATION

Critical requirements:

- Reuse Phase 3's dedicated per-user profile.
- Never access the personal Chrome profile.
- Never expose session cookies or browser credentials to the frontend.
- Never log sensitive session data.
- Never allow one student to access another student's jobs or images.
- Validate ownership on every job and image endpoint.
- Protect image download endpoints.
- Use safe file paths.
- Prevent arbitrary filesystem access.
- Limit concurrent browser jobs.
- Handle browser shutdown safely.

Do not use stealth plugins, fingerprint spoofing, CAPTCHA bypasses, or 2FA bypasses.

Do not bypass Google account protections or access controls.

## 8. GOOGLE FLOW UI AUTOMATION RELIABILITY

Google Flow is a consumer web application whose UI may change.

Therefore:

- Inspect the live UI before implementing selectors.
- Prefer accessible roles, labels, and stable selectors.
- Avoid fragile absolute XPath selectors.
- Verify each important interaction.
- Handle introductory popups conditionally.
- Handle existing projects.
- Handle model availability changes.
- Handle unexpected dialogs.
- Handle account restrictions and generation limits.

Do not assume a click succeeded without checking the resulting page state.

Do not claim that Google Flow provides a supported public automation API unless verified.

Before implementing automation, assess whether the intended interaction is permitted and technically viable. If Google blocks the workflow or its terms prohibit the proposed automation, stop and report the limitation. Do not bypass protections.

## 9. IMAGE RESULT VALIDATION

A job is COMPLETED only if:

1. Google Flow actually generated an image.
2. The actual generated image was identified.
3. The image was downloaded successfully.
4. The file passed validation.
5. The image was saved successfully.
6. The correct user can retrieve and view it.

An HTTP 200 response or successful button click is not proof of image generation.

## 10. TESTING

Implement tests for:

- Authentication missing or expired.
- Project initialization.
- Intro popup handling.
- Agent mode disabled.
- Image mode selected.
- Model selection.
- Aspect ratio selection.
- Image count selection.
- Prompt submission.
- Successful generation.
- Generation failure.
- Timeout.
- Image download.
- Corrupt or empty download.
- Storage failure.
- User ownership.
- Concurrent job handling.
- Browser crash and recovery.
- Frontend progress and result rendering.

Run existing regression tests.

Build the frontend.

Report exact test counts and actual command exit codes.

Separate mocked tests from real Google Flow integration tests.

Do not describe mocked tests as live verification.

## 11. DOCUMENTATION

Update:

- PHASE_4_IMPLEMENTATION_REPORT.md
- CHANGELOG.md
- PROGRESS.md
- API_DOCUMENTATION.md
- Relevant AI core phase documentation.

Document architecture, endpoints, job lifecycle, security controls, limitations, and test results.

## 12. STRICT SCOPE

Implement Phase 4 only.

Do not redesign unrelated UniPilot modules.

Do not break:
- Existing authentication.
- Existing BYOK providers.
- Existing Exam Rescue.
- Existing Lecture-to-Learning.
- Existing AI Academic Assistant.
- Existing Phase 3 Google Flow connection.
- Existing ImageJob data.

Preserve existing APIs and database compatibility.

## 13. IMPLEMENTATION ORDER

Follow this order:

1. Inspect Phase 3 and current image-generation architecture.
2. Confirm Google Flow session reuse works.
3. Investigate whether the required UI workflow is technically and permissibly automatable.
4. Produce an implementation plan.
5. Implement project initialization.
6. Implement image configuration.
7. Implement prompt submission.
8. Implement generation monitoring.
9. Implement image download and validation.
10. Implement secure image storage.
11. Implement frontend generation UI.
12. Implement job status and result rendering.
13. Run tests and production build.
14. Perform a genuine end-to-end test with a real Google Flow image.
15. Write the implementation report.

If the supported automation path is not viable, stop before building a misleading or insecure workaround.

## 14. FINAL ACCEPTANCE CRITERIA

Phase 4 is complete only when I can:

1. Open UniPilot.
2. Open the image-generation interface.
3. Enter an image prompt.
4. Select a supported model.
5. Select an aspect ratio.
6. Select a supported image count.
7. Click Generate.
8. Have UniPilot perform the verified workflow.
9. Receive the actual generated image.
10. View and download it inside UniPilot.

No placeholder images.
No fake success states.
No simulated generation presented as real.
No unsupported API assumptions.

After completing Phase 4, provide the full implementation report and STOP. Wait for my explicit approval before starting Phase 5.