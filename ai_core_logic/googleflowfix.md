UNIPILOT AI — GOOGLE FLOW AUTOMATION FIX
Phase 1: Reuse Existing Projects + Run Playwright in the Background
Use the following Antigravity skills in the appropriate order:
/grill-me → /plan → /browser → /gravitas → /goal → /learn
You are working on my existing UniPilot AI project.
Your task is to fix two Google Flow automation problems without breaking the existing image-generation functionality.
This task is limited to project reuse and background browser execution. Do not start unrelated Phase 2 or Phase 3 work.

1. CURRENT PROBLEMS
I have attached a screenshot of my actual Google Flow interface.
The Google Flow account already contains multiple previously created projects.
Currently, the Playwright automation behaves like this:

User clicks Generate Image in UniPilot AI.
Playwright opens a separate visible Chrome window.
It navigates to Google Flow.
It opens the first Google Flow link.
Google Flow displays its home/project screen.
The automation clicks New Project.
A new project is created for every image-generation request.
It submits the image-generation prompt.

This behavior is unnecessary.
There are two problems:
Problem A: The automation creates unnecessary Google Flow projects instead of reusing existing projects.
Problem B: The automation opens a visible Chrome window whenever the user clicks Generate Image. I want the complete Playwright workflow to execute in the background.
2. REQUIRED TOOL WORKFLOW
Step 1 — /grill-me
Review the existing architecture and identify any critical ambiguities before implementation.
Focus on:

How Google Flow projects are identified.
How existing projects are listed.
How project IDs or URLs are extracted.
Whether a project ID is already stored in the database.
How the dedicated browser profile is authenticated.
Whether background/headless execution can reuse the existing authenticated session.

Do not ask unnecessary questions when the codebase or screenshot already provides the answer.
If an essential decision cannot be established safely, ask me before making an irreversible change.
Step 2 — /plan
Before editing code, prepare a technical plan.
Include:

Relevant files.
Existing automation architecture.
Project selection strategy.
Project ID persistence strategy.
Background browser execution strategy.
Authentication compatibility.
Test plan.
Rollback strategy.

Do not modify code until the plan is internally consistent.
Step 3 — /browser
Inspect the real Google Flow interface and UniPilot AI application.
Use browser inspection to determine:

How existing project cards are represented.
How to identify project names and project URLs.
How to open an existing project.
Whether the selected project opens successfully.
Whether image generation can be initiated inside it.
Whether background/headless execution works with the authenticated session.

Use actual DOM inspection and browser evidence wherever possible.
Do not rely exclusively on guessed CSS selectors or text matching.

3. PROBLEM A — REUSE EXISTING GOOGLE FLOW PROJECTS
Current incorrect behavior
The automation currently creates a new Google Flow project for every image-generation request.
Remove this behavior from the normal image-generation workflow.
Expected behavior
When a user clicks Generate Image:

Open or initialize the existing Google Flow automation session.
Navigate to the Google Flow home/project page.
Wait until existing projects are actually loaded.
Inspect available project cards.
Identify a suitable existing project.
Open that existing project.
Wait until the project workspace is ready.
Submit the user's image-generation prompt inside that project.
Wait for the real generation result.
Download and save the generated image through the existing workflow.

Do not click New Project during normal image generation.
Project selection strategy
Implement a deterministic selection strategy:
Priority 1:

If UniPilot AI already has a valid configured Google Flow project ID for the user, reuse that project.

Priority 2:

If no project ID is configured, inspect the available existing projects.
Select the most recently used suitable existing project.
Persist its project ID or stable URL for future requests.

Priority 3:

For subsequent generations, reuse the previously selected project.
Verify that the project still exists and is accessible before using it.

If the stored project becomes unavailable:

Inspect the existing project list again.
Select another existing project.
Update the stored project reference.
Continue only after confirming that the project workspace is open.

If no existing projects are available:

Stop the automation.
Return a clear, actionable error.
Do not silently create a new project.
Ask for permission before any new-project creation.

Important implementation requirements

Inspect the existing Google Flow project URL structure.
Extract project IDs from actual browser URLs or reliable DOM attributes.
Do not invent project IDs.
Do not hardcode a random project URL.
Do not depend on fragile card positions such as the first card always being correct.
Handle loading states and empty project lists.
Handle deleted or inaccessible projects.
Prevent duplicate project selection operations.
Prevent duplicate image-generation submissions.
Preserve existing image-generation model and aspect-ratio settings.

Persistence
Investigate whether the current UniPilot AI database already supports storing the selected Google Flow project.
Prefer the smallest compatible change.
If persistence is required, associate the selected project with the correct user.
Do not store project IDs globally if different users can have different Google Flow accounts.
Do not unnecessarily redesign the database schema.

4. PROBLEM B — BACKGROUND PLAYWRIGHT EXECUTION
Current incorrect behavior
When the user clicks Generate Image, a separate Chrome window appears.
I do not want the user to see this automation window.
The automation should run in the background.
Expected behavior
The user experience should be:

User opens UniPilot AI.
User enters an image prompt.
User selects model, aspect ratio and generation count.
User clicks Generate Image.
The UniPilot preview immediately displays its loading animation.
The Generation Status drawer shows real lifecycle states.
Google Flow automation runs without opening a visible browser window.
The generated image is downloaded and saved.
The actual generated image appears in UniPilot AI.
The user can continue interacting with the website.

The user should never need to interact with a separate Chrome window during a normal authenticated generation.
Inspect the current browser architecture
Inspect:

google_flow_runner.py
Playwright launch configuration.
launchPersistentContext or existing browser-context initialization.
Dedicated Chrome user-data directory.
Browser profile locking.
Authentication/session persistence.
Node.js subprocess management.
Python process lifecycle.
Browser context cleanup.

Determine exactly why a visible Chrome window opens.
Background execution strategy
Evaluate the safest supported approach for this project.
Prefer:

Playwright headless execution using a dedicated authenticated automation profile, if Google Flow supports it.
A persistent browser context where required.
Proper isolation from the user's normal Chrome profile.
Reusing authenticated sessions.
Explicit browser process lifecycle management.
Background subprocess execution without blocking the Node.js event loop.

Do not blindly switch to headless mode without testing.
If Google Flow requires headed authentication or a browser feature unavailable in headless mode:

Identify the exact limitation.
Preserve the existing authenticated session.
Investigate a supported background execution architecture.
Do not use unreliable window-hiding tricks as the primary solution.
Do not claim that background execution works until it has been verified.

Authentication requirements

Reuse the existing dedicated Google Flow profile.
Do not repeatedly log in when a valid session exists.
Do not hardcode email addresses or passwords.
Do not expose credentials in logs.
Do not bypass CAPTCHA or MFA.
If manual authentication is required, pause safely and explain why.
Do not create repeated login attempts.

Browser resource management
Ensure:

No duplicate Playwright browsers are launched for one job.
No unnecessary browser windows are created.
No profile-lock conflicts occur.
Browser contexts close after completion or failure.
Python processes terminate correctly.
Failed jobs release browser resources.
Multiple jobs cannot accidentally corrupt the same browser profile.

If concurrent image-generation requests are unsupported by the existing Google Flow profile, implement safe serialization rather than launching conflicting browser sessions.

5. PRESERVE THE EXISTING IMAGE GENERATION SYSTEM
Do not break:

ImageGenerationPage.jsx
VisualPreviewArea.jsx
GenerationStatusDrawer.jsx
GalleryDrawer.jsx
ImageJob model.
Existing image-generation API.
Image download and storage.
img-fx pixels-organic reveal animation.
Model selection.
Aspect-ratio selection.
Generation count.
Prompt handling.
Existing BYOK functionality.

Do not replace real Google Flow generation with mock data.
Do not fake job completion.
Do not change the frontend API contract unless a confirmed issue requires it.

6. IMPLEMENTATION — /gravitas
After the plan and browser inspection:

Implement the project reuse logic.
Implement project ID persistence if necessary.
Remove automatic New Project creation from normal generation.
Implement safe background Playwright execution.
Preserve authentication.
Add appropriate timeouts.
Add explicit error handling.
Add structured, non-sensitive logs.
Add unit tests for project selection and reuse.
Add integration tests for automation lifecycle.
Add tests preventing accidental New Project creation.
Add tests for browser process cleanup.
Run frontend and backend tests.
Run the production build.

Keep changes modular and limited to the required functionality.

7. AUTONOMOUS VERIFICATION — /goal
Continue debugging until the following acceptance criteria are verified.
Project reuse tests

[ ] Existing Google Flow projects are detected.
[ ] A valid existing project is selected.
[ ] The selected project opens successfully.
[ ] A generation request uses the selected project.
[ ] A second generation reuses the same project.
[ ] No new project is created during normal generation.
[ ] An unavailable project is handled safely.
[ ] No-project scenarios return a clear error.

Background execution tests

[ ] Generate Image does not open a visible Chrome window.
[ ] Playwright executes in the intended background mode.
[ ] Existing authentication remains valid.
[ ] Google Flow can be accessed.
[ ] Prompt submission works.
[ ] Image generation works.
[ ] Image download works.
[ ] Browser resources are cleaned up.
[ ] UniPilot AI remains interactive.
[ ] The actual generated image appears in the preview.

Regression tests

[ ] Loading animation still works.
[ ] Generation Status shows real job states.
[ ] Gallery still works.
[ ] Download still works.
[ ] Failed generation is handled correctly.
[ ] No duplicate generation jobs are created.

If a real Google Flow test cannot be performed, report exactly why. Do not substitute a mocked test and call it real-browser verification.

8. STRICT SCOPE
This is the first targeted automation correction.
Do not implement:

Unrelated UI redesign.
New image-generation providers.
A new authentication system.
A new project-creation workflow.
Phase 2 browser-freeze optimization unless a direct regression prevents this task.
Unrelated database redesign.

Do not stage or commit files.
Do not overwrite unrelated changes in my repository.

9. FINAL REPORT
Provide a detailed report containing:

Root cause of automatic New Project creation.
How existing projects are now identified.
How the selected project is persisted.
How subsequent generations reuse it.
Root cause of the visible Chrome window.
Background execution architecture selected.
Whether authenticated headless execution works.
Files changed.
Tests and build results.
Real browser verification results.
Screenshots proving project reuse.
Screenshots proving the absence of a visible automation window, alongside evidence that the job actually ran.
Any remaining limitations.

Definition of Done:
A user clicks Generate Image in UniPilot AI. No separate visible Chrome window appears. The automation uses an already-existing Google Flow project, submits the prompt, generates and downloads the actual image, and displays it in UniPilot AI.
Do not report completion until the actual workflow has been verified.
