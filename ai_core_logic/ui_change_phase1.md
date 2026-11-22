# UNIPILOT AI — PHASE 1: IMAGE STUDIO UI REDESIGN + BORDER BEAM EFFECT

## 1. Project Context

You are working on the existing UniPilot AI project.

UniPilot AI is a MERN-based academic AI platform with an existing Google Flow image-generation integration.

The Image Studio currently supports:
- Image prompt submission.
- Three Google Flow models.
- Aspect ratio selection.
- Generation count selection.
- Image generation through Google Flow.
- Automatic image downloading.
- Persistent image storage.
- Generated image gallery.
- Image preview.
- Generation lifecycle monitoring.

The image-generation functionality is already working.

Your task is to redesign the Image Studio frontend to match the reference screenshot supplied by the user.

**This is a frontend UI redesign, not an image-generation backend rewrite.**

## 2. Reference Design — Follow Closely

Use the user-provided reference screenshot as the primary design reference.

The desired design is a premium, modern AI image-generation workspace.

### Overall design

- Main background: very light cool grey / cloud white.
- Sidebar: deep navy.
- Primary accent: vibrant orange.
- Text: dark navy/near-black.
- Cards: white with subtle borders.
- Rounded corners with restrained radii.
- Soft, natural shadows.
- Generous spacing.
- Premium academic SaaS appearance.

Avoid:
- Excessive gradients.
- Too many accent colours.
- Excessive glassmorphism.
- Overly large empty spaces.
- Unnecessary decorative components.
- Changing the existing application's global design system.

Preserve existing typography and design tokens where possible.

## 3. Image Studio Header Navigation

Create a clean header at the top of the Image Studio.

It should contain:

- Home breadcrumb.
- Image Studio title.
- Generation Status control.
- Gallery control.
- Academic AI Suite badge on the right.

### Generation Status interaction

When the user clicks Generation Status:

- Display the existing generation lifecycle/progress interface in a right-side panel.
- Show the current job's actual progress.
- Display the existing pipeline stages.
- Show execution logs where supported.
- Display meaningful error information if a job fails.
- Provide a way to close the panel.
- Support responsive layouts.

Important:
Reuse the existing generation-job status API and state management. Do not create fake progress or hardcoded completed states.

When no generation is active, show a suitable empty state.

### Gallery interaction

When the user clicks Gallery:

- Display the generated images in a gallery view.
- Retrieve images from the existing backend gallery API.
- Display the actual generated images.
- Show generation status where available.
- Display the prompt, model and creation date where available.
- Support opening an image preview.
- Preserve the existing full-resolution download functionality.
- Support refresh and loading states.
- Handle failed jobs without pretending they contain images.

The gallery must show images belonging only to the authenticated user.

Do not replace existing image-storage or gallery APIs.

## 4. Main Image Creation Card

Create a large white card in the main workspace.

At the top, display:

Image icon + "Create an image"

### Prompt input

Create a prominent prompt textarea.

The visible label must be:

**Prompt**

Placeholder:

"What do you want to create?"

Requirements:
- Comfortable typing area.
- Clear visual hierarchy.
- Multiline input.
- Preserve the existing prompt character limit and validation.
- Retain the exact prompt submitted by the user.
- Responsive width.
- Attractive orange focus state.

### BorderBeam effect — IMPORTANT

Add the Beam effect from Libraries.dev specifically to:

1. Prompt input container.
2. Generate Image button container.

Use the following implementation instructions supplied by the user.

Install:

`npm install border-beam`

Import:

`import { BorderBeam } from 'border-beam';`

Reference usage:

`<BorderBeam size="md" colorVariant="colorful" strength={0.7}>`
`  <YourCard>Content</YourCard>`
`</BorderBeam>`

Supported properties:
- size: "md" | "sm" | "line" | "pulse-inner" | "pulse-outside"
- colorVariant: "colorful" | "mono" | "ocean" | "sunset"
- strength: 0-1
- active: boolean
- theme: "light" | "dark"

Documentation:
https://libraries.dev/beam.html

### Visual requirements for BorderBeam

For the prompt input:
- Use a restrained orange/sunset glow.
- Make the beam visible but not distracting.
- Activate the effect on focus or when the user is interacting with the prompt.
- Keep the text readable.
- Avoid an excessively bright border.

For the Generate Image button:
- Use an orange-themed beam.
- Keep the button's orange appearance.
- Make the effect subtle and premium.
- Avoid reducing button text contrast.

IMPORTANT IMPLEMENTATION RULES:

- First inspect the installed React version and compatibility.
- Read the actual package documentation and verify its exports and API.
- Do not assume the example API works exactly as written without checking.
- Use the component according to its actual package implementation.
- Do not wrap an existing component in a way that breaks its layout, accessibility or click behavior.
- If the package is incompatible, report the issue and propose a compatible implementation rather than introducing a broken dependency.

## 5. Model Selection

Keep the existing three model options.

Display them as clean selectable cards or radio-style controls:

1. Nano Banana Pro
2. Nano Banana 2 Lite
3. Nano Banana 2.1

Requirements:
- Clearly highlight the selected model.
- Orange border and radio indicator for selection.
- Unselected options use neutral borders.
- Preserve the existing model values and backend mappings.
- Default selection must remain consistent with the existing application behavior.

Do not hardcode a different model in the backend.

## 6. Aspect Ratio

Display a compact dropdown.

Options:
- 16:9
- 4:3
- 1:1
- 3:4
- 9:16

Requirements:
- Preserve existing values.
- Show the currently selected value.
- Maintain the existing default.
- Pass the exact selection to the existing generation API.

## 7. Generation Count

Display a compact dropdown.

Options:
- 1
- 2
- 3
- 4

Requirements:
- Preserve existing validation.
- Use the existing generation-count state.
- Pass the exact selected count to the backend.

## 8. Generate Image Button

Create a prominent orange button.

Label:

"Generate Image"

Include an appropriate image-generation icon.

Requirements:
- Clear hover and active states.
- Subtle orange glow.
- BorderBeam effect.
- Accessible button text.
- Loading/disabled state during submission.
- Prevent accidental duplicate submissions.
- Preserve existing form validation.

When clicked, it must submit the actual prompt, selected model, aspect ratio and generation count through the existing image-generation workflow.

Do not replace real API calls with mock functions.

## 9. Bottom Visual Area

Below the prompt and settings, create a large visual area matching the reference screenshot.

The reference contains a wide, softly blurred Himalayan landscape with warm orange light particles.

For Phase 1:

- Create a visually appealing static placeholder using an appropriate local asset or CSS treatment.
- Use a wide landscape aspect ratio.
- Keep the placeholder softly blurred.
- Add a subtle orange particle/ambient-light visual if it can be achieved without excessive complexity.
- Ensure it looks premium.
- Do not use a fake generated image.
- Do not claim that the placeholder is a generated result.

This area will receive the actual animated image-generation/reveal effect in Phase 2.

Keep the implementation easy to integrate with Phase 2.

## 10. Responsive Layout

Desktop:
- Dark navy sidebar.
- Main content with generous spacing.
- Horizontal model selection.
- Aspect ratio and count controls aligned neatly.
- Wide visual area.

Tablet:
- Adapt model cards and controls.
- Prevent horizontal overflow.
- Keep the prompt usable.

Mobile:
- Stack controls vertically where necessary.
- Preserve readable text.
- Keep Generate Image accessible.
- Make Generation Status and Gallery accessible.

Do not break the existing application navigation.

## 11. Preserve Existing Backend and Automation

This is extremely important.

Do not modify or break:

- Google Flow browser automation.
- Playwright runner.
- Google Flow authentication.
- Google Flow project handling.
- Image generation services.
- Image job controllers.
- MongoDB schemas.
- Image storage.
- Image download implementation.
- User authentication.
- Tenant isolation.
- Existing API contracts.

You may make frontend integration changes if required, but preserve all existing backend contracts.

If a frontend change requires an API modification, stop and explain why before making an unnecessary backend change.

## 12. Code Quality

Before editing:

1. Inspect the current Image Studio implementation.
2. Identify existing components and state management.
3. Identify the existing gallery and job-monitoring implementations.
4. Identify existing CSS/Tailwind conventions.
5. Check dependencies and React compatibility.
6. Prepare a short implementation plan.

Then implement the redesign using reusable components.

Avoid:
- Duplicating existing components.
- Creating unnecessary dependencies.
- Rewriting working business logic.
- Removing existing functionality.
- Adding fake data.
- Suppressing errors.

Keep the code maintainable.

## 13. Testing

After implementation:

- Run frontend unit tests.
- Run frontend production build.
- Check browser console errors.
- Check responsive layouts.
- Verify model selection.
- Verify aspect ratio selection.
- Verify generation count selection.
- Verify prompt submission.
- Verify Generation Status opens and displays real job data.
- Verify Gallery displays real generated images.
- Verify image preview and download.
- Verify BorderBeam effects render correctly.

Perform at least one genuine image-generation test through the existing Google Flow integration.

Do not claim live generation passed unless it was actually executed.

## 14. Documentation

Create:

`PHASE_1_IMAGE_STUDIO_UI_REPORT.md`

Include:
- Files inspected.
- Files modified.
- Components created or reused.
- BorderBeam integration details.
- UI changes.
- Existing functionality preserved.
- Tests and actual exit codes.
- Production build result.
- Screenshots of the completed UI.
- Any known issues.

## 15. Strict Scope

This is Phase 1 only.

Do not install or integrate `img-fx` or `three` in this phase.

Do not implement the animated image-reveal effect yet.

Do not modify the Google Flow automation to solve unrelated issues.

Do not begin Phase 2.

Wait for explicit user approval after delivering the Phase 1 report.

## Completion Criteria

Phase 1 is complete only when:

1. Image Studio visually follows the supplied reference.
2. Prompt, model, aspect ratio and count controls work.
3. Generation Status displays actual job information.
4. Gallery displays actual generated images.
5. Generate Image submits through the existing backend.
6. BorderBeam works on the prompt and Generate Image button.
7. Existing Google Flow image generation remains functional.
8. Tests and production build complete successfully.
9. Documentation and screenshots are provided.

Implement Phase 1 only. Stop and wait for approval.