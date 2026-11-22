# UNIPILOT AI — PHASE 2: ANIMATED IMAGE GENERATION REVEAL

You are continuing development of my existing UniPilot AI project.

Phase 1 Image Studio UI is complete.

The current implementation includes:
- Two-column Image Studio layout.
- Compact prompt input with Libraries.dev BorderBeam.
- Model dropdown.
- Aspect ratio dropdown.
- Generation count dropdown.
- Generate Image button.
- Large right-side VisualPreviewArea.
- GalleryDrawer.
- GenerationStatusDrawer.
- Working Google Flow image generation pipeline.

Now implement Phase 2: an animated image-generation reveal effect using the Libraries.dev `img-fx` component.

IMPORTANT:
This is an enhancement to the existing image preview experience, NOT a replacement for the actual image-generation backend.

Do not rebuild the Image Studio.

---

# 1. LIBRARIES.DEV IMAGE GENERATION EFFECT

Documentation:
https://libraries.dev/image.html

Install:

npm install img-fx three

Usage:

import { ImageGeneration } from 'img-fx';

<ImageGeneration
  preset="pixels-organic"
  images={['/img/a.jpg', '/img/b.jpg']}
  autoReveal
>
  <div
    className="card"
    style={{
      width: 320,
      height: 320,
      borderRadius: 20
    }}
  />
</ImageGeneration>

Documented props:

- preset: "pixels-organic" | "pixels-mechanic" | "sweep-gradient"
- images: array of image URLs the loader dissolves into
- autoReveal: boolean, runs the reveal cycle automatically

The component uses a WebGL pixel-mosaic shader that resolves into the real image.

`three` is a peer dependency.

React 18 or newer is required.

## Installation instructions

1. Inspect frontend/package.json and package-lock.json.
2. Check whether `img-fx` and `three` are already installed.
3. Install only missing packages inside the frontend directory:

   npm install img-fx three

4. Verify package compatibility with the existing React version.
5. Inspect the actual installed package documentation and API.
6. Do not assume undocumented props or methods.
7. Do not modify node_modules manually.

---

# 2. MAIN ANIMATION EXPERIENCE

Use the `pixels-organic` preset.

The desired visual experience:

When a real image-generation job finishes successfully, the generated image should appear through an elegant animated pixel-mosaic reveal.

The visual sequence should feel like:

1. Google Flow generates the actual image.
2. Backend completes the image-generation job.
3. Frontend receives the completed job and actual image URL.
4. The preview enters its reveal-animation state.
5. Organic pixel particles/mosaic gradually resolve.
6. The actual generated image becomes fully visible.
7. The completed image remains displayed in the preview.

The animation should feel smooth, premium, futuristic and satisfying.

Do not simulate image generation while the backend is still working.

The reveal animation must start only after the actual generated image is available.

---

# 3. INTEGRATE WITH VisualPreviewArea

Inspect:

frontend/src/components/image/VisualPreviewArea.jsx

Integrate `ImageGeneration` into the existing preview component.

Requirements:

- Use the actual generated image URL from the existing backend response.
- Pass the real image URL to the `images` property.
- Use `preset="pixels-organic"`.
- Use `autoReveal` according to the documented API.
- Preserve the selected aspect ratio.
- Preserve responsive dimensions.
- Avoid stretching or distorting generated images.
- Preserve existing empty, loading, generating, success and error states.
- Preserve image download functionality.
- Preserve existing image preview/modal functionality if present.

Do not use sample URLs such as `/img/a.jpg`.

Do not use hardcoded demo images.

Do not generate fake image URLs.

The actual completed image URL must be used.

---

# 4. ANIMATION LIFECYCLE

Implement the reveal effect carefully.

READY STATE:
- Keep the existing empty preview UI.
- Do not run the animation without an actual image.

GENERATING STATE:
- Preserve the existing generation progress UI.
- Do not show the final-image reveal animation prematurely.
- Do not display fake generated images.

SUCCESS STATE:
- Receive the actual generated image URL.
- Ensure the image is loaded and available.
- Trigger the `pixels-organic` reveal.
- Once completed, keep the actual image visible.

NEW GENERATION:
- When a new real image is generated, trigger a fresh reveal for that image.
- Avoid replaying the animation unnecessarily on unrelated React renders.
- Handle changes in image URLs correctly.

ERROR STATE:
- Preserve existing error UI.
- Do not run the reveal effect if generation fails.

IMPORTANT:
Inspect the actual `img-fx` lifecycle behavior and supported props before implementing animation triggers.

Do not invent callback props or undocumented methods.

If `autoReveal` is sufficient for the required behavior, use it.

---

# 5. ANIMATION QUALITY

Use:
- `pixels-organic` preset.
- Smooth organic pixel-mosaic transitions.
- Correct image aspect ratio.
- Rounded corners consistent with UniPilot AI.
- Clean clipping and overflow handling.
- Responsive rendering.

Visual direction:

"An elegant organic pixel-mosaic transformation where a newly generated image gradually materializes from a dynamic field of tiny pixels. The pixels should resolve smoothly into the actual image, creating a premium futuristic AI-generation experience. Avoid harsh flashes, distracting effects, abrupt transitions, or excessive visual noise."

The animation must not:
- Distort the actual image.
- Cause layout shifts.
- Block the interface after completion.
- Replay continuously without reason.
- Cause memory leaks.
- Leave a black WebGL canvas covering the final image.

---

# 6. PERFORMANCE AND FALLBACK

This application must remain usable on ordinary laptops.

Requirements:

- Dispose of WebGL resources correctly.
- Avoid creating unnecessary animation instances.
- Handle component unmounting.
- Handle rapid changes between generated images.
- Avoid memory leaks.
- Do not run multiple reveal animations simultaneously for the same preview.
- Respect reduced-motion preferences where technically possible.

FALLBACK:

If WebGL is unavailable, the browser does not support the effect, or the animation fails:

- Display the actual generated image normally.
- Do not leave the preview blank.
- Do not break Gallery or image download functionality.
- Handle errors gracefully.

The real image must always remain accessible even if the animation fails.

---

# 7. PRESERVE EXISTING FUNCTIONALITY

Do not unnecessarily modify:

- Google Flow Playwright automation.
- Python automation scripts.
- Google Flow authentication.
- Model-selection automation.
- Backend image-generation services.
- ImageJob lifecycle.
- API routes or contracts.
- Database models.
- Authentication.
- User data.
- GalleryDrawer.
- GenerationStatusDrawer.
- Prompt BorderBeam implementation.

Do not replace the existing generation workflow with a frontend animation.

The animation is only a visual effect applied after real image generation completes.

---

# 8. TESTING AND VISUAL VERIFICATION

After implementation:

1. Run relevant frontend tests.
2. Run frontend production build.
3. Verify the `img-fx` package imports correctly.
4. Verify the `three` dependency.
5. Open Image Studio in Chrome.
6. Trigger a real image generation only if safe and practical.
7. Confirm that the actual generated image URL reaches ImageGeneration.
8. Inspect the complete pixel-organic reveal.
9. Verify the final image remains visible.
10. Verify a second generated image triggers a fresh reveal.
11. Verify fallback behavior if WebGL is unavailable.
12. Verify Gallery and download functionality.

Capture screenshots or a short recording of:
- Existing empty preview.
- Actual generated image entering the reveal.
- Pixel-organic reveal in progress.
- Final fully revealed image.

Do not claim that the animation works unless you actually observe it in the browser.

Do not claim real generation success unless a real job completes.

---

# 9. FINAL REPORT

Provide:

- Files inspected.
- Files modified.
- Packages installed and versions.
- How `ImageGeneration` was integrated.
- How actual backend image URLs are passed.
- How new generations trigger fresh reveals.
- How WebGL fallback works.
- Test results.
- Production build result.
- Browser verification result.
- Screenshot/recording locations.
- Remaining limitations.

Do not stage or commit files.

Start by inspecting the existing Image Studio implementation and the official `img-fx` component API. Then implement Phase 2 without disturbing Phase 1 functionality. 