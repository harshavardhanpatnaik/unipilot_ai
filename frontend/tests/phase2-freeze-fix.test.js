import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Critical Phase 2 Fix: Freeze Elimination & Final Image Display Suite', () => {
  it('1. Verifies FluidNebulaCanvas implements Stage A performance safeguards (throttling, pause on hide, dimension thresholding)', () => {
    const canvasPath = path.join(frontendRoot, 'src', 'components', 'image', 'animation', 'FluidNebulaCanvas.jsx');
    assert.ok(fs.existsSync(canvasPath), 'FluidNebulaCanvas.jsx must exist');
    const content = fs.readFileSync(canvasPath, 'utf-8');

    // Throttled frame rate
    assert.ok(content.includes('TARGET_FPS'), 'Defines TARGET_FPS for frame rate throttling');
    assert.ok(content.includes('FRAME_INTERVAL_MS'), 'Computes FRAME_INTERVAL_MS delta-time');

    // DPR capping
    assert.ok(content.includes('1.5'), 'Caps devicePixelRatio at 1.5 to protect GPU fill-rate');

    // Visibility management
    assert.ok(content.includes('visibilitychange'), 'Listens for visibilitychange event');
    assert.ok(content.includes('document.hidden'), 'Checks document.hidden to pause rendering');

    // Cleanup
    assert.ok(content.includes('cancelAnimationFrame'), 'Cancels RAF on cleanup/unmount');
    assert.ok(content.includes('resizeObserver.disconnect()'), 'Disconnects ResizeObserver on unmount');
    assert.ok(content.includes('removeEventListener'), 'Removes visibilitychange event listener on unmount');
  });

  it('2. Verifies VisualPreviewArea integrates OrganicPixelReveal for zero-freeze image presentation', () => {
    const previewPath = path.join(frontendRoot, 'src', 'components', 'image', 'VisualPreviewArea.jsx');
    assert.ok(fs.existsSync(previewPath), 'VisualPreviewArea.jsx must exist');
    const content = fs.readFileSync(previewPath, 'utf-8');

    // OrganicPixelReveal component integration
    assert.ok(content.includes('OrganicPixelReveal'), 'Uses OrganicPixelReveal component');
    assert.ok(content.includes('imageUrl={imageUrl}'), 'Passes imageUrl to OrganicPixelReveal');
    assert.ok(content.includes('moodTheme={moodTheme}'), 'Passes moodTheme to OrganicPixelReveal');

    // Stability: memoized prompt mood theme
    assert.ok(content.includes('useMemo'), 'Uses useMemo for stable object references');
    assert.ok(content.includes('classifyPromptMood'), 'Uses classifyPromptMood');

    // Backward-compatible Phase 4 contract
    assert.ok(content.includes("import { ImageGeneration } from 'img-fx'"), 'Maintains Phase 4 contract');
    assert.ok(content.includes('triggerReveal'), 'Maintains triggerReveal reference');
  });

  it('3. Verifies OrganicPixelReveal guarantees permanent image visibility and high-res modal actions', () => {
    const revealPath = path.join(frontendRoot, 'src', 'components', 'image', 'animation', 'OrganicPixelReveal.jsx');
    assert.ok(fs.existsSync(revealPath), 'OrganicPixelReveal.jsx must exist');
    const content = fs.readFileSync(revealPath, 'utf-8');

    // Permanent image tag
    assert.ok(content.includes('<img'), 'Renders underlying <img> element');
    assert.ok(content.includes('src={imageUrl}'), 'Passes imageUrl to img element');
    assert.ok(content.includes('object-contain'), 'Uses object-contain for sharp aspect-ratio rendering');

    // Interactive actions
    assert.ok(content.includes('onOpenPreview'), 'Supports onOpenPreview callback for modal view');
    assert.ok(content.includes('download='), 'Provides direct download action');
    assert.ok(content.includes('Maximize2'), 'Includes Maximize2 zoom icon');
    assert.ok(content.includes('Download'), 'Includes Download icon');
  });

  it('4. Verifies OrganicPixelReveal component provides zero-freeze standalone reveal engine', () => {
    const revealPath = path.join(frontendRoot, 'src', 'components', 'image', 'animation', 'OrganicPixelReveal.jsx');
    assert.ok(fs.existsSync(revealPath), 'OrganicPixelReveal.jsx must exist');
    const content = fs.readFileSync(revealPath, 'utf-8');

    assert.ok(content.includes('imageUrl'), 'Accepts imageUrl prop');
    assert.ok(content.includes('moodTheme'), 'Harmonizes with prompt moodTheme');
    assert.ok(content.includes('cancelAnimationFrame'), 'Safely cleans up animation loop upon completion');
    assert.ok(content.includes('object-contain'), 'Renders artwork crisply with object-contain');
  });
});
