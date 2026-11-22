import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');

describe('Phase 4 Frontend: Google Flow Image Studio & Integration Suite', () => {
  it('1. Verifies imageJob.service.js exists and exports all required client methods', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'imageJob.service.js');
    assert.ok(fs.existsSync(servicePath), 'imageJob.service.js must exist');
    const content = fs.readFileSync(servicePath, 'utf-8');

    assert.ok(content.includes('export async function createImageJob'));
    assert.ok(content.includes('export async function getImageJob'));
    assert.ok(content.includes('export async function listImageJobs'));
    assert.ok(content.includes('export async function cancelImageJob'));
    assert.ok(content.includes('export function getImageUrl'));
  });

  it('2. Enforces security: No credentials, session tokens or raw cookies stored in client storage', () => {
    const servicePath = path.join(frontendRoot, 'src', 'services', 'imageJob.service.js');
    const serviceContent = fs.readFileSync(servicePath, 'utf-8');
    assert.ok(!serviceContent.includes('localStorage.setItem'), 'localStorage must not be used in image service');
    assert.ok(!serviceContent.includes('sessionStorage.setItem'), 'sessionStorage must not be used in image service');

    const pagePath = path.join(frontendRoot, 'src', 'pages', 'ImageGenerationPage.jsx');
    const pageContent = fs.readFileSync(pagePath, 'utf-8');
    assert.ok(!pageContent.includes('localStorage.setItem(\'google_flow'), 'localStorage must not store Google session info');
    assert.ok(!pageContent.includes('sessionStorage.setItem(\'google_flow'), 'sessionStorage must not store Google session info');
  });

  it('3. Verifies ImageGenerationPage.jsx contains all generation controls and supported models', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'ImageGenerationPage.jsx');
    assert.ok(fs.existsSync(pagePath), 'ImageGenerationPage.jsx must exist');
    const content = fs.readFileSync(pagePath, 'utf-8');

    // Model options
    assert.ok(content.includes('Nano Banana Pro'), 'Supports Nano Banana Pro model');
    assert.ok(content.includes('Nano Banana 2 Lite'), 'Supports Nano Banana 2 Lite model');
    assert.ok(content.includes('Nano Banana 2.1'), 'Supports Nano Banana 2.1 model');

    // Aspect ratios
    assert.ok(content.includes('16:9'), 'Supports 16:9');
    assert.ok(content.includes('4:3'), 'Supports 4:3');
    assert.ok(content.includes('1:1'), 'Supports 1:1');
    assert.ok(content.includes('3:4'), 'Supports 3:4');
    assert.ok(content.includes('9:16'), 'Supports 9:16');

    // Mode and Agent settings
    assert.ok(content.includes('Mode: Image'), 'Shows Mode: Image');
    assert.ok(content.includes('Agent: OFF'), 'Shows Agent: OFF');

    // Prompt area & actions
    assert.ok(content.includes('textarea'), 'Includes textarea for prompt');
    assert.ok(content.includes('Generate Image'), 'Includes Generate button');
    assert.ok(content.includes('Reset Form'), 'Includes Clear prompt / Reset button');
  });

  it('4. Verifies ImageGenerationPage.jsx implements the 11 lifecycle generation states', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'ImageGenerationPage.jsx');
    const content = fs.readFileSync(pagePath, 'utf-8');

    const expectedStates = [
      'ready',
      'preparing',
      'opening_flow',
      'configuring',
      'submitting_prompt',
      'generating',
      'downloading',
      'saving_result',
      'completed',
      'failed',
      'cancelled',
    ];

    for (const st of expectedStates) {
      assert.ok(content.includes(st), `Must handle state: ${st}`);
    }
  });

  it('5. Verifies ImageGenerationPage.jsx has VisualPreviewArea and gallery drawer integration', () => {
    const pagePath = path.join(frontendRoot, 'src', 'pages', 'ImageGenerationPage.jsx');
    const content = fs.readFileSync(pagePath, 'utf-8');

    // Embedded gallery section removed; gallery now in GalleryDrawer
    assert.ok(content.includes('VisualPreviewArea'), 'Has VisualPreviewArea for image preview');
    assert.ok(content.includes('Download'), 'Provides download functionality');
    assert.ok(content.includes('Download Full Resolution'), 'Provides full resolution view button');
    assert.ok(content.includes('Retry Generation'), 'Provides retry functionality on failure');
    assert.ok(content.includes('GalleryDrawer'), 'Gallery drawer for managing past jobs');
  });

  it('6. Verifies AppRoutes.jsx and Sidebar.jsx include Image Studio navigation', () => {
    const routesPath = path.join(frontendRoot, 'src', 'routes', 'AppRoutes.jsx');
    const routesContent = fs.readFileSync(routesPath, 'utf-8');
    assert.ok(routesContent.includes('image-generation'), 'Route /image-generation is registered');
    assert.ok(routesContent.includes('ImageGenerationPage'), 'ImageGenerationPage component is loaded');

    const sidebarPath = path.join(frontendRoot, 'src', 'layouts', 'Sidebar.jsx');
    const sidebarContent = fs.readFileSync(sidebarPath, 'utf-8');
    assert.ok(sidebarContent.includes('/image-generation'), 'Sidebar contains /image-generation link');
    assert.ok(sidebarContent.includes('Image Studio'), 'Sidebar label is Image Studio');
  });

  it('7. Verifies VisualPreviewArea.jsx has img-fx ImageGeneration integration with pixels-organic preset', () => {
    const componentPath = path.join(frontendRoot, 'src', 'components', 'image', 'VisualPreviewArea.jsx');
    assert.ok(fs.existsSync(componentPath), 'VisualPreviewArea.jsx must exist');
    const content = fs.readFileSync(componentPath, 'utf-8');

    // img-fx import and component
    assert.ok(content.includes("import { ImageGeneration } from 'img-fx'"), 'Imports ImageGeneration from img-fx');
    assert.ok(content.includes('ImageGeneration'), 'Uses ImageGeneration component');

    // pixels-organic preset
    assert.ok(content.includes('preset="pixels-organic"'), 'Uses pixels-organic preset');

    // autoReveal configuration
    assert.ok(content.includes('autoReveal={false}'), 'Configures autoReveal as false for manual control');

    // triggerReveal method for animation control
    assert.ok(content.includes('triggerReveal'), 'Has triggerReveal function for manual reveal control');
    assert.ok(content.includes('imgGenRef'), 'Uses ref for ImageGeneration component');

    // Uses actual image URL variable (not hardcoded)
    assert.ok(content.includes('imageUrl'), 'Passes imageUrl to component');
  });

  it('8. Verifies img-fx package and three are installed in frontend dependencies', () => {
    const packagePath = path.join(frontendRoot, 'package.json');
    const content = fs.readFileSync(packagePath, 'utf-8');

    // Check for img-fx and three in dependencies
    assert.ok(content.includes('"img-fx"'), 'img-fx is in dependencies');
    assert.ok(content.includes('"three"'), 'three is in dependencies');
  });
});
