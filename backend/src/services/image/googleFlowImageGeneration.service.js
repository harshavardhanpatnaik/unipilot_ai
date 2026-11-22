import AppError from '../../utils/AppError.js';

/**
 * Google Flow Image Generation Configuration & Parameter Service
 *
 * Implements Phase 4 Steps 3 to 8:
 * - Mode: Image (Agent mode OFF)
 * - Model: Nano Banana Pro, Nano Banana 2 Lite, Nano Banana 2.1
 * - Aspect Ratio: 16:9, 4:3, 1:1, 3:4, 9:16
 * - Count: x1, x2, x3, x4
 * - Prompt validation and submission
 * - Generation monitoring selectors and thresholds
 */

export const SUPPORTED_MODELS = [
  'Nano Banana Pro',
  'Nano Banana 2 Lite',
  'Nano Banana 2.1',
];

export const SUPPORTED_ASPECT_RATIOS = ['16:9', '4:3', '1:1', '3:4', '9:16'];

export const SUPPORTED_IMAGE_COUNTS = [1, 2, 3, 4];

export const UI_SELECTORS = {
  // Agent mode toggle
  AGENT_TOGGLE: [
    'button[role="switch"][aria-label*="Agent" i]',
    'input[type="checkbox"][aria-label*="Agent" i]',
    'button:has-text("Agent")',
  ],
  // Mode selection
  IMAGE_MODE_BUTTON: [
    'button:has-text("Image")',
    '[role="tab"]:has-text("Image")',
    'button[aria-label="Image mode"]',
    'button[aria-label="Image"]',
  ],
  VIDEO_MODE_BUTTON: [
    'button:has-text("Video")',
    '[role="tab"]:has-text("Video")',
    'button[aria-label="Video mode"]',
  ],
  // Model selector
  MODEL_DROPDOWN: [
    'button[aria-haspopup="listbox"]',
    'button:has-text("Nano Banana")',
    '[data-testid="model-selector"]',
    'button[aria-label*="model" i]',
  ],
  // Aspect ratio
  ASPECT_RATIO_PREFIX: 'button:has-text',
  // Prompt textarea
  PROMPT_INPUT: [
    'textarea[placeholder*="Describe" i]',
    'textarea[placeholder*="Prompt" i]',
    'textarea',
    'input[type="text"][placeholder*="Describe" i]',
  ],
  // Generation triggers
  GENERATE_BUTTON: [
    'button:has-text("Generate")',
    'button:has-text("Create")',
    'button[aria-label="Generate"]',
    'button[type="submit"]',
  ],
  // Progress indicators
  GENERATING_INDICATOR: [
    '.generating',
    '[aria-busy="true"]',
    '.spinner',
    'text="Generating..."',
    'text="Creating..."',
  ],
  // Completed result images
  GENERATED_IMAGE: [
    'img[src^="blob:"]',
    'img[src*="googleusercontent.com"]',
    '.flow-image-result img',
    '[data-testid="generated-image"] img',
  ],
  // Download buttons
  DOWNLOAD_BUTTON: [
    'button[aria-label*="Download" i]',
    'button:has-text("Download")',
    'a[download]',
  ],
};

/**
 * Validates requested generation parameters.
 *
 * @param {object} params
 * @param {string} params.prompt
 * @param {string} [params.model]
 * @param {string} [params.aspectRatio]
 * @param {number} [params.imageCount]
 * @returns {object} Clean, normalized parameters
 */
export function validateGenerationParams({ prompt, model, aspectRatio, imageCount }) {
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    throw AppError.badRequest('A non-empty image prompt is required.');
  }

  const cleanPrompt = prompt.trim();
  if (cleanPrompt.length > 1000) {
    throw AppError.badRequest('Image prompt cannot exceed 1000 characters.');
  }

  const selectedModel = model ? model.trim() : 'Nano Banana Pro';
  if (!SUPPORTED_MODELS.includes(selectedModel)) {
    throw AppError.badRequest(
      `Unsupported model "${selectedModel}". Supported models: ${SUPPORTED_MODELS.join(', ')}.`
    );
  }

  const selectedRatio = aspectRatio ? aspectRatio.trim() : '16:9';
  if (!SUPPORTED_ASPECT_RATIOS.includes(selectedRatio)) {
    throw AppError.badRequest(
      `Unsupported aspect ratio "${selectedRatio}". Supported ratios: ${SUPPORTED_ASPECT_RATIOS.join(', ')}.`
    );
  }

  const count = imageCount ? parseInt(imageCount, 10) : 1;
  if (isNaN(count) || !SUPPORTED_IMAGE_COUNTS.includes(count)) {
    throw AppError.badRequest(
      `Unsupported image count ${imageCount}. Supported counts: ${SUPPORTED_IMAGE_COUNTS.join(', ')}.`
    );
  }

  return {
    prompt: cleanPrompt,
    model: selectedModel,
    aspectRatio: selectedRatio,
    imageCount: count,
    mode: 'image',
    agent: false,
  };
}

export default {
  SUPPORTED_MODELS,
  SUPPORTED_ASPECT_RATIOS,
  SUPPORTED_IMAGE_COUNTS,
  UI_SELECTORS,
  validateGenerationParams,
};
