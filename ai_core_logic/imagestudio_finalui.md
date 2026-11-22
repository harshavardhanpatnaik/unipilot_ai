# UNIPILOT AI — IMAGE STUDIO FINAL UI CORRECTION

You are continuing development of my existing UniPilot AI project.

Codex has already implemented an initial two-column Image Studio layout, but the result is not visually satisfactory.

Your task is to refine and complete the existing implementation.

## IMPORTANT INSTRUCTIONS

- Do not rebuild the page from scratch.
- Inspect the current implementation before editing.
- Preserve working functionality and existing Codex changes.
- Work only on Image Studio UI and directly related components/styles.
- Actual Google Flow image generation is already working. Do not break it.
- Do not stage or commit files.

---

# 1. FIX THE LEFT CONTROL PANEL

The left side currently consumes too much space because model selection uses three large cards.

Replace the three model cards with ONE compact dropdown.

Existing model options:

- Nano Banana Pro
- Nano Banana 2 Lite
- Nano Banana 2.1

Requirements:

- Use a clean native or existing project dropdown component.
- Display the currently selected model.
- Preserve existing model-selection state and actual model identifiers.
- Preserve the existing API payload.
- Do not modify backend model identifiers or contracts.
- Make the dropdown compact and consistent with the other controls.

The left panel should contain:

1. Prompt
2. Model dropdown
3. Aspect Ratio dropdown
4. Generation Count dropdown
5. Generate Image button
6. Reset Form action

Use compact spacing and proper alignment.

Do not allow controls to stretch unnecessarily.

# 2. REDUCE PROMPT BOX SIZE

The current prompt textarea is too large.

Target dimensions:

- Approximately 100–120px height on desktop.
- Full available width of the left control panel.
- Comfortable text entry.
- Rounded corners.
- Proper internal padding.
- Character count positioned neatly above or beside the textarea.

Preserve the existing 1000-character limit.

Keyboard behavior:

- Enter submits the prompt.
- Shift + Enter inserts a new line.
- Empty prompts cannot be submitted.
- Prevent duplicate submissions.
- Preserve the existing Generate Image button behavior.

Do not break prompt state or generation functionality.

# 3. ADJUST THE TWO-COLUMN LAYOUT

Create a balanced two-column workspace.

Desktop:

- Left control panel: approximately 300–340px.
- Right image preview: use the remaining available width.
- Gap: approximately 24–32px.
- Align the top of both columns.
- Avoid excessive empty space below the left controls.
- Keep the preview visually dominant without making it excessively tall.

The preview must adapt to the selected aspect ratio:

- 16:9: wide landscape.
- 1:1: square.
- 9:16: portrait.

Use responsive CSS.

On smaller screens:

- Stack controls above the preview.
- Prevent horizontal overflow.

Do not use fixed dimensions that break on different screen sizes.

# 4. IMPORTANT — USE LIBRARIES.DEV BORDER-BEAM COMPONENT

I specifically want the BorderBeam effect from Libraries.dev.

Documentation:
https://libraries.dev/beam.html

Installation:

npm install border-beam

Usage:

import { BorderBeam } from 'border-beam';

<BorderBeam size="md" colorVariant="colorful" strength={0.7}>
  <YourCard>Content</YourCard>
</BorderBeam>

Documented props:

- size: "md" | "sm" | "line" | "pulse-inner" | "pulse-outside"
- colorVariant: "colorful" | "mono" | "ocean" | "sunset"
- strength: 0–1, glow intensity
- active: boolean, pauses animation when false
- theme: "light" | "dark"

The component wraps a child element and animates a glowing beam around its border.

It supports React 18 or newer and ships with zero runtime dependencies.

## Installation requirements

1. Inspect frontend/package.json and package-lock.json.
2. Check whether `border-beam` is already installed.
3. If it is already installed, reuse it.
4. If it is missing, install it inside the frontend directory using:

   npm install border-beam

5. Do not install duplicate packages or unnecessary animation libraries.
6. Verify the actual installed package API and use the documented props correctly.

## APPLY BORDERBEAM TO THE PROMPT BOX

Use this exact visual configuration as the starting point:

<BorderBeam
  size="md"
  colorVariant="sunset"
  strength={0.7}
  active={true}
  theme="light"
>
  <YourPromptContainer />
</BorderBeam>

Adapt the child component to the actual existing prompt textarea implementation.

IMPORTANT: This is a design and integration example. Do not replace the real prompt textarea with a dummy component.

The BorderBeam must wrap the actual prompt container while preserving the textarea's functionality.

The textarea must remain:
- Editable.
- Focusable.
- Keyboard accessible.
- Fully usable.
- Properly sized.

## REQUIRED GLOW DESIGN

Use this design direction:

"Create an ultra-clean, premium animated border glow around the prompt textarea. Use a warm sunset gradient consisting of vivid orange, amber, and soft golden-orange tones. The glow should travel smoothly and continuously around the entire rounded rectangular border, covering the top, right, bottom, and left edges equally. Use a subtle, elegant orange outer glow with a slightly brighter moving highlight. Keep the center of the textarea clean white. The effect must feel refined, modern, and premium — not excessively bright, distracting, or neon-like. The border animation must form one continuous, seamless loop with no broken segments, missing edges, flickering, or sudden color changes."

## FIX THE CURRENT BORDER PROBLEMS

The existing screenshot shows:
- Faint orange glow around only some edges.
- An unwanted blue line along the bottom.
- Disconnected or incomplete animation.
- Inconsistent border appearance.

Completely fix these problems.

Requirements:

1. Use `colorVariant="sunset"`.
2. Start with `size="md"` and `strength={0.7}`.
3. Ensure the beam is visible around all four edges.
4. Remove the unwanted blue bottom border.
5. Remove conflicting blue focus outlines and pseudo-elements.
6. Avoid duplicate border layers.
7. Avoid clipping the beam with incorrect overflow settings.
8. Maintain a consistent rounded border.
9. Keep the textarea background white.
10. Ensure the animation is smooth and continuous.
11. Respect `prefers-reduced-motion`.
12. Do not add a second CSS animation on top of BorderBeam.

If the component's default styling conflicts with the existing textarea styling, inspect the package implementation and adjust the wrapper/container CSS carefully.

Do not modify the package source inside node_modules.

If the documented component cannot produce the desired effect, investigate its supported configuration first. Do not silently replace it with an unrelated implementation.

# 5. RIGHT-SIDE IMAGE PREVIEW

Refine the existing VisualPreviewArea.

Requirements:

- Make preview dimensions balanced with the overall workspace.
- Keep the preview centered and aligned.
- Display actual generated images returned by the existing backend.
- Preserve the selected aspect ratio.
- Use appropriate object-fit without image distortion.
- Maintain a clean dark navy background for empty/loading states.
- Keep ready, generating, success and error states.
- Preserve image download functionality.

Do not use hardcoded demo images or mock generation results.

# 6. HEADER AND DRAWERS

Preserve the existing header functionality.

Generation Status:
- Opens the existing GenerationStatusDrawer.
- Displays actual job information and progress.

Gallery:
- Opens the existing GalleryDrawer.
- Displays previously generated images.
- Preserves existing retrieval and download functionality.

Remove the embedded gallery from the bottom of the main Image Studio page.

Do not remove or replace the existing drawers.

# 7. VISUAL DESIGN SYSTEM

Follow the existing UniPilot AI design language:

- Deep navy.
- Warm orange/tangerine accent.
- Cloud-white surfaces.
- Clean borders.
- Restrained shadows.
- Consistent typography.
- Premium academic SaaS appearance.

Avoid:

- Oversized cards.
- Excessive spacing.
- Large unnecessary controls.
- Random gradients.
- Multiple competing accent colors.
- Excessive shadows.
- Inconsistent corner radii.

The result should feel compact, balanced, polished and professional.

# 8. STRICT PRESERVATION RULES

Do not unnecessarily modify:

- Google Flow Playwright automation.
- Python automation scripts.
- Google Flow authentication.
- Model selection automation.
- Backend image-generation services.
- ImageJob lifecycle.
- API routes or contracts.
- Database models.
- Authentication.
- User data.

Do not implement Phase 2 yet.

Specifically, do not integrate:

- img-fx
- three.js
- ImageGeneration
- pixels-organic

We will implement image-generation reveal animations separately after the UI is approved.

# 9. TESTING AND VISUAL VERIFICATION

After implementation:

1. Run relevant frontend tests.
2. Run the frontend production build.
3. Open the actual Image Studio page in Chrome using Playwright if available.
4. Inspect the rendered layout at desktop resolution.
5. Inspect the BorderBeam effect closely.
6. Verify all four edges have the orange animated glow.
7. Verify the blue bottom border is completely gone.
8. Verify the model dropdown works.
9. Verify aspect ratio and count dropdowns work.
10. Verify Enter and Shift+Enter behavior.
11. Verify Generate Image works without duplicate submissions.
12. Verify Gallery and Generation Status drawers.
13. Verify actual generated images display correctly.

Capture screenshots of:

- Final desktop layout.
- Compact prompt and model dropdown.
- Prompt BorderBeam close-up.
- Gallery drawer.
- Generation Status drawer.
- Actual generated image in the preview, if a real generation test is safe and available.

Do not claim browser verification unless you actually inspect the browser.

Do not claim successful image generation unless a real generation succeeds.

# 10. FINAL REPORT

Tell me:

- What was wrong with the existing implementation.
- What you changed.
- Which files you modified.
- Whether the model cards were replaced by a dropdown.
- Whether the prompt box is now compact.
- Whether Libraries.dev BorderBeam was integrated.
- Which BorderBeam props and configuration were used.
- Whether all four edges animate correctly.
- Whether the blue bottom border is gone.
- Test results.
- Production build result.
- Browser verification result.
- Screenshot locations.
- Remaining issues.

Do not stage or commit files.

Start by inspecting the existing Codex implementation, the current prompt textarea, the installed BorderBeam package and its documentation. Then implement the corrections carefully.