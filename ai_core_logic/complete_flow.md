# UNIPILOT AI — GOOGLE FLOW IMAGE GENERATION: COMPLETE WORKFLOW FIX

## ROLE

Act as a Senior Browser Automation Engineer, Python Playwright Engineer, MERN Stack Developer, and QA Engineer.

Your task is to fix the existing Google Flow image-generation integration in UniPilot AI.

**The objective is simple: Make UniPilot Image Studio generate and download images reliably using the actual Google Flow website and the exact workflow described below.**

I have provided a 17-page PDF containing screenshots of the complete manual Google Flow workflow. Treat those screenshots as the primary visual reference. Carefully inspect all pages before implementing anything.

Do not use Google Search AI Mode, Google Imagen API, Gemini API, or any alternative image-generation provider for this task.

We are continuing with Google Flow.

---

# PART 1 — STRICT PROJECT RULES

1. Inspect the existing project architecture before modifying files.
2. Reuse the existing Google Flow integration wherever possible.
3. Do not create a second, duplicate automation system.
4. Do not redesign the UniPilot frontend.
5. Do not change the Image Studio layout, theme, or existing user workflow.
6. Do not break existing authentication, JWT, MongoDB, user isolation, BYOK configuration, or other AI features.
7. Do not remove existing functionality.
8. Do not use mock images, placeholder responses, or fake success messages.
9. Never report image generation as completed unless an actual image has been generated, downloaded, verified, saved, and made available to the frontend.
10. Do not use stealth plugins, anti-detection techniques, CAPTCHA bypasses, or unauthorized authentication methods.

**Important:** Do not assume that the existing Google Flow automation is correct. Investigate the actual cause of previous failures.

# PART 2 — FIRST INVESTIGATE THE EXISTING FAILURES

Before changing the automation, inspect:

- Existing Google Flow Python scripts.
- Existing Node.js automation services.
- Image-generation controllers and routes.
- ImageJob model and job lifecycle.
- Dedicated Chrome profile management.
- Google Flow authentication/session persistence.
- Image downloading and file storage.
- Frontend Image Studio integration.
- Existing execution logs and error handling.

Investigate these previously observed failures:

### Error A — Browser launch failure

`BrowserType.launch_persistent_context: Target page, context or browser has been closed`

Investigate:

- Chrome profile locking.
- Multiple Chrome processes.
- Simultaneous persistent-context launches.
- Incorrect browser executable or launch arguments.
- Headless/headed configuration.
- Incorrect cleanup of browser processes.
- Chrome profile being opened by another process.

### Error B — Prompt editor not found

`Prompt input editor not found in Google Flow workspace.`

### Error C — Overlay intercepting clicks

`cdk-overlay-backdrop ... intercepts pointer events`

Investigate whether Google Flow menus, dialogs, overlays, or popovers are still open when Playwright attempts to interact with the prompt editor.

Do not blindly add `force=True` to every click. Correctly identify and close the relevant overlay.

### Error D — Incorrect workspace assumptions

The existing implementation may be using an outdated Google Flow interface or incorrect selectors.

Compare the existing implementation with the supplied PDF screenshots.

Produce a short root-cause analysis before implementing the fix.

# PART 3 — EXACT GOOGLE FLOW WORKFLOW

Implement the following workflow in the same sequence.

## STEP 1 — Launch Chrome

- Launch Google Chrome using the existing dedicated UniPilot persistent user profile.
- Use a visible, headed browser.
- Do not launch a headless browser.
- Reuse the existing authenticated Google session.
- Do not create a new temporary profile for every generation.
- Do not open the user's unrelated personal Chrome profile.

If a Chrome profile chooser appears on the first setup:

- Allow the user to select the required Google account manually.
- Continue with the selected profile.
- Do not repeatedly show the profile chooser after a valid dedicated session has been established.

If Google authentication is missing or expired:

- Display the visible browser.
- Allow the user to log in manually.
- Allow the user to complete 2FA or other Google security checks themselves.
- Verify that the user is authenticated before proceeding.

Do not ask for Google passwords in the UniPilot application.

## STEP 2 — Open Google Flow

Follow the same navigation approach as the PDF:

1. Open Google.
2. Search for `Google Flow`.
3. Identify the official Google Flow result.
4. Verify the destination belongs to the official Google Flow domain.
5. Open the official result.

Do not click advertisements or unrelated results.

Use the official Google Flow destination observed in the PDF where it remains valid. Verify the actual destination before navigating.

Wait until the Flow page is fully loaded.

## STEP 3 — Open Google Flow workspace

The homepage displays a large Google Flow heading.

Find the button:

`Create with Google Flow`

Click it.

Wait for the next page.

If Google login is required, allow manual authentication and then continue.

## STEP 4 — Create a new project

After entering Google Flow, locate:

`New project`

Click it.

Wait until the project workspace loads.

Do not assume the workspace is ready merely because the URL changed.

Verify that its main interface is visible.

## STEP 5 — Handle the Omni introduction popup

Sometimes Google Flow displays an introduction dialog:

`Introducing Omni 1.2`

It may show a `Get started` button.

If this dialog appears:

1. Wait until the dialog is visible.
2. Locate the actual `Get started` button.
3. Click it.
4. Wait for the dialog to disappear.
5. Verify that the main workspace has loaded.

If the dialog does not appear, skip this step.

Do not repeatedly click the button or wait indefinitely for a dialog that is not present.

## STEP 6 — Verify the actual workspace

The expected workspace contains:

**Left sidebar:**

- All media
- Characters
- Scenes
- Library
- Tools

**Right-side panel:**

- Untitled session
- Greeting such as `Hi Harshavardhan`
- `What would you like to create?`

The session panel may initially contain an X/close icon beside `Untitled session`.

If this introductory session panel is visible:

1. Locate the close icon associated specifically with the introductory session.
2. Close it.
3. Verify that the main workspace displays:

`Start creating or drop media`

Do not accidentally close the entire project or browser tab.

## STEP 7 — Locate the prompt composer

Find the composer containing:

`What do you want to create?`

This is the actual prompt input area.

Inspect the live DOM and identify the currently active editable element.

Do not rely on old selectors from the previous implementation.

The composer may change its position depending on the workspace state.

Use visible, enabled, interactable elements.

## STEP 8 — Turn Agent OFF

The composer contains an `Agent` option.

The required configuration is:

**Agent = OFF**

If Agent is enabled:

1. Click the Agent control.
2. Verify that the active white/highlighted Agent state disappears.
3. Verify that Agent is now disabled.

If Agent is already disabled, do nothing.

Do not accidentally toggle Agent ON.

## STEP 9 — Open image-generation settings

The composer has a model/settings control.

Click it to open the settings popover.

The PDF screenshots show the following options:

### Generation mode

- Image
- Video

Select:

**Image**

### Aspect ratio

- 16:9
- 4:3
- 1:1
- 3:4
- 9:16

Select the aspect ratio supplied by the UniPilot frontend.

### Model

The required model is:

**Nano Banana 2.1**

Select it explicitly.

Do not accidentally select:

- Nano Banana Pro
- Nano Banana 2 Lite

Verify the selected model before submitting.

### Thinking level

The available options may include:

- Low
- Medium
- High

This option is optional and may not be available for every account.

Do not make the workflow depend on it.

Use the default setting when unavailable.

### Extra throughput / generation count

The PDF shows multiple generation-count options.

Select the requested image count:

- 1
- 2
- 3
- 4

Do not confuse this setting with the aspect ratio.

If the account exposes a different label or layout, inspect the actual available controls before interacting.

## STEP 10 — Close the settings popover

After selecting the required configuration:

- Click the same settings/model control again, if that is how the current UI closes the popover.
- Alternatively, use the appropriate close mechanism.
- Verify that the popover is closed.

Make sure the composer is accessible again.

Do not leave the settings overlay open when attempting to enter the prompt.

## STEP 11 — Enter the user's prompt

Receive the following values from the existing UniPilot Image Studio job:

- Prompt
- Model
- Aspect ratio
- Generation count

Enter the exact user prompt into:

`What do you want to create?`

Verify that the complete prompt has been entered correctly.

Do not modify, truncate, or silently replace the prompt.

## STEP 12 — Submit generation

Locate the arrow/send button in the composer.

Click it once.

Verify that the prompt has actually been submitted.

Wait for Google Flow to generate the image.

Do not assume generation succeeded merely because the send button was clicked.

## STEP 13 — Detect the generated image

Wait for the actual generated image to appear in the workspace.

Use reliable conditions:

- A new media item appears.
- The image has finished loading.
- The image is not just a skeleton or loading placeholder.
- The generated image belongs to the current prompt/job.

Handle generation delays with a configurable timeout.

If Google Flow returns an error, record the actual error.

Do not create a fake completed job.

## STEP 14 — Open the three-dot menu

After the generated image is visible:

1. Locate the newly generated image.
2. Hover over that image.
3. Wait for its image-specific controls.
4. Locate the three-dot menu.
5. Click it.

The menu may contain:

- Favourite
- Reuse prompt
- Animate
- Add to prompt
- Download
- Copy
- Rename
- Share
- Set project cover
- Flag output
- Move to bin

Select:

**Download**

Do not accidentally select Copy or another menu item.

## STEP 15 — Select Original size

The Download menu may open a submenu.

The PDF shows:

- Original size
- Upscaled

For this workflow, select:

**Original size**

Do not choose Upscaled unless the user explicitly requests it.

Wait for the browser download event.

Use Playwright's download handling rather than assuming that clicking Download means the file has been saved.

## STEP 16 — Verify and save the downloaded image

After downloading:

1. Capture the actual downloaded file.
2. Verify that the file exists.
3. Verify that the file size is greater than zero.
4. Verify that the image format is valid.
5. Verify the image dimensions where possible.
6. Move/copy the image into UniPilot's existing image-storage location.
7. Associate it with the correct ImageJob and authenticated user.
8. Store the correct file reference in MongoDB.

Do not expose Google cookies, profile directories, authentication tokens, or private browser data to the frontend.

Do not depend on a temporary browser download directory that gets deleted after the automation ends.

## STEP 17 — Display the final image in UniPilot

After successful download and storage:

- Update ImageJob to `completed`.
- Provide the correct image URL or file reference.
- Display the actual generated image in the existing Generated Gallery.
- Display the image under the correct job.
- Preserve the prompt, selected model, aspect ratio, generation count, and timestamp.

If any step fails:

- Set the job to `failed`.
- Save a meaningful error message.
- Show the actual failure in the existing Lifecycle Monitor.
- Allow the user to retry.

Never mark a job completed if the image has not been saved and verified.

---

# PART 4 — IMPORTANT PLAYWRIGHT IMPLEMENTATION REQUIREMENTS

Google Flow's UI can change. Build the automation to handle real UI states instead of depending on one fixed sequence of CSS selectors.

Use the following approach:

1. Prefer accessible roles and labels.
2. Prefer exact visible text where appropriate.
3. Verify visibility and enabled state before clicking.
4. Use DOM inspection when a control is ambiguous.
5. Use screenshots for debugging.
6. Wait for meaningful UI states rather than arbitrary long sleeps.
7. Handle popovers, dialogs, and overlays explicitly.
8. Avoid clicking hidden duplicate elements.
9. Avoid coordinates as the primary interaction mechanism.
10. Never use `force=True` as a general solution to interaction failures.

For important transitions, save diagnostic screenshots:

- Chrome launched.
- Google Flow homepage.
- Create with Google Flow.
- New project.
- Omni introduction, if present.
- Main workspace.
- Agent disabled.
- Image settings open.
- Model selected.
- Aspect ratio selected.
- Settings closed.
- Prompt entered.
- Generation submitted.
- Generated image visible.
- Three-dot menu open.
- Download submenu open.
- Download completed.

Store these screenshots in a dedicated diagnostic folder associated with the job.

Do not capture passwords or sensitive authentication information.

# PART 5 — BROWSER PROFILE AND SESSION PERSISTENCE

This is extremely important.

We previously experienced browser launch errors and repeated authentication issues.

Implement correct persistent browser lifecycle management:

- One persistent UniPilot Chrome profile per user.
- Correct exclusive profile locking.
- Prevent simultaneous launches against the same profile.
- Use a per-user/job queue or lock.
- Reuse the existing authenticated session.
- Do not create a new profile for every image generation.
- Do not delete valid profile data after successful generation.
- Do not terminate unrelated Chrome processes.
- Clean up only browser processes owned by the current automation task.

If the application restarts:

- The existing Google Flow session should remain available.
- The user should not have to authenticate again if the saved session is still valid.

If the Google session genuinely expires, ask the user to reconnect manually.

Also investigate the previously reported BYOK persistence issue:

- The user's API key must remain saved across application restarts.
- The user must not be asked to paste the same API key again after every restart.
- Preserve the existing encrypted credential storage implementation.
- Never store API keys in plaintext.
- Never log or expose API keys.
- Do not overwrite a valid saved key with an empty value during login or restart.

Do not confuse Google Flow session authentication with the user's BYOK API credentials. They are separate authentication systems.

# PART 6 — CONCURRENCY AND ERROR HANDLING

Implement safe handling for:

- Two generation requests submitted simultaneously.
- Chrome profile already in use.
- Chrome unexpectedly closing.
- Google Flow loading slowly.
- Login session expiry.
- Introduction popup appearing or not appearing.
- Agent accidentally enabled.
- Model dropdown changing.
- Aspect ratio options changing.
- Settings overlay blocking clicks.
- Prompt editor not appearing.
- Generation timeout.
- Download timeout.
- Invalid downloaded file.
- Duplicate job submission.
- Application restart during generation.

Do not silently retry indefinitely.

Use bounded retries for recoverable errors.

Do not retry CAPTCHA challenges automatically. Stop and request manual user intervention.

# PART 7 — TESTING REQUIREMENTS

Do not stop after inspecting the code.

Perform real tests using the dedicated Chrome profile.

### Test 1 — Browser launch

Verify that the persistent Chrome context opens successfully in headed mode.

### Test 2 — Google Flow navigation

Verify the complete navigation to the official Google Flow workspace.

### Test 3 — New project and onboarding

Verify New Project and handle the Omni introduction popup correctly.

### Test 4 — Workspace setup

Verify:

- Introductory session closed when present.
- Agent OFF.
- Image mode.
- Nano Banana 2.1.
- Correct aspect ratio.
- Correct generation count.

### Test 5 — Real image generation

Use a simple test prompt:

`Generate a photorealistic red apple on a clean white background, studio lighting, high detail.`

Verify that Google Flow actually generates an image.

### Test 6 — Real download

Open the image's three-dot menu.

Select Download → Original size.

Verify that a real image file is downloaded and saved.

### Test 7 — UniPilot integration

Verify that the generated image appears in the existing Image Studio gallery.

### Test 8 — Persistence

Restart the Node.js backend and frontend.

Verify:

- The saved BYOK API key remains available.
- The Google Flow dedicated profile remains authenticated, provided Google has not expired the session.
- The user does not have to repeat the setup unnecessarily.

### Test 9 — Error handling

Test a recoverable failure and verify that the UI shows the actual error rather than a false success.

Keep automated tests separate from genuine live Google Flow tests.

Do not claim live tests passed if they were only mocked.

# PART 8 — UI REQUIREMENTS

Do not redesign Image Studio.

Preserve the current layout, colors, controls, and Generated Gallery.

Only fix existing readability or interaction bugs if directly necessary for the workflow.

The existing user selections must continue to work:

- Model
- Aspect ratio
- Generation count
- Prompt

Keep the current lifecycle monitor and execution logs.

Make error messages understandable and useful.

# PART 9 — DOCUMENTATION

Update:

- CHANGELOG.md
- PROGRESS.md
- Existing Google Flow implementation documentation
- API documentation, if an API contract changes
- Create `GOOGLE_FLOW_WORKFLOW_FIX_REPORT.md`

The report must include:

1. Root cause of previous failures.
2. Files modified.
3. Architecture changes.
4. Exact Google Flow workflow implemented.
5. Security and persistence handling.
6. Tests executed.
7. Actual test outputs and exit codes.
8. Screenshots/evidence.
9. Remaining limitations.

Do not claim a test passed without evidence.

# PART 10 — STRICT SCOPE

This task is exclusively about fixing the existing Google Flow image-generation workflow.

Do not:

- Switch to Google AI Mode.
- Integrate a different image-generation API.
- Introduce another provider.
- Redesign the frontend.
- Rewrite unrelated modules.
- Start another project phase.
- Remove existing functionality.

First investigate, then implement the smallest correct fix.

# FINAL ACCEPTANCE CRITERIA

The task is complete only when this actual user journey works:

1. User logs into UniPilot.
2. User's saved BYOK key remains available.
3. User opens Image Studio.
4. User enters an image prompt.
5. User selects the required model, aspect ratio, and image count.
6. User clicks Generate Image.
7. The existing dedicated Chrome profile opens.
8. Google Flow loads using the saved authenticated session.
9. A new project is created.
10. The onboarding popup is handled if it appears.
11. The introductory session is closed if present.
12. Agent is OFF.
13. Image mode is selected.
14. Nano Banana 2.1 is selected.
15. Correct aspect ratio and image count are selected.
16. The exact prompt is submitted.
17. Google Flow generates the actual image.
18. The image's three-dot menu is opened.
19. Download → Original size is selected.
20. The real downloaded file is verified and saved.
21. The generated image appears in UniPilot's Generated Gallery.
22. The job is marked completed only after successful verification.

**If the workflow cannot be completed, report the exact failing step and its evidence. Do not fake success or silently replace the Google Flow integration.**

After implementation, STOP and wait for my approval before making unrelated changes.