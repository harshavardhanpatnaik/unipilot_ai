/**
 * UniPilot AI - Educational Image Generation Abstraction
 * 
 * Provides an optional, decoupled image generation interface for academic workflows.
 * Never a mandatory dependency for core agent operations.
 * Resolves user credentials server-side via BYOK.
 */

import { resolveUserDecryptedKey } from '../../services/llm.service.js';
import { logger } from '../../utils/logger.js';
import { normalizeAIError } from '../utils/aiErrorHandler.js';

/**
 * Supported image generation providers and models
 */
export const IMAGE_CAPABILITIES = {
  openai: {
    supported: true,
    models: ['dall-e-3', 'dall-e-2'],
    defaultModel: 'dall-e-3',
  },
  gemini: {
    supported: false, // Core text provider, image generation handled via diagrams/fallbacks
    models: [],
    defaultModel: null,
  },
  groq: {
    supported: false, // Text/LPU inference only
    models: [],
    defaultModel: null,
  },
  openrouter: {
    supported: false,
    models: [],
    defaultModel: null,
  },
  anthropic: {
    supported: false, // Claude text/vision only
    models: [],
    defaultModel: null,
  },
};

/**
 * Generates an educational diagram or placeholder fallback when image API is not available
 * @param {Object} options
 * @param {string} options.title - Diagram title
 * @param {string} options.concept - Academic concept
 * @param {string} [options.type='flowchart'] - Diagram type
 * @returns {Object} Diagram descriptor
 */
export function generateDiagramFallback({ title, concept, type = 'flowchart' }) {
  return {
    success: true,
    isDiagramFallback: true,
    type: 'diagram',
    format: 'mermaid',
    title: title || concept || 'Concept Diagram',
    diagramCode: `graph TD\n    A["${title || concept || 'Core Concept'}"] --> B["Key Principles"]\n    A --> C["Applications"]\n    B --> D["Sub-topics"]\n    C --> D`,
    message: 'Visual representation generated using technical diagram markup.',
  };
}

/**
 * Generates an educational image using the student's BYOK provider credentials if supported
 * 
 * @param {string} userId - Authenticated student ID
 * @param {Object} options
 * @param {string} options.prompt - Descriptive image prompt
 * @param {string} [options.size='1024x1024'] - Image dimensions
 * @param {string} [options.style='natural'] - Image style ('vivid' or 'natural')
 * @returns {Promise<Object>} Generated image result or fallback diagram
 */
export async function generateEducationalImage(userId, { prompt, size = '1024x1024', style = 'natural', title, concept } = {}) {
  if (!prompt && !concept) {
    throw new Error('Prompt or concept is required for image generation');
  }

  try {
    const { provider, apiKey } = await resolveUserDecryptedKey(userId);

    const capabilities = IMAGE_CAPABILITIES[provider];
    if (!capabilities || !capabilities.supported) {
      logger.info(`[ImageService] Provider '${provider}' does not support direct image generation. Returning diagram fallback.`);
      return generateDiagramFallback({ title, concept: concept || prompt });
    }

    // OpenAI DALL-E integration
    if (provider === 'openai') {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000); // 45s timeout for image gen

      try {
        const response = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: capabilities.defaultModel,
            prompt: `Educational academic diagram or illustration: ${prompt}. Clean, labeled, textbook style, high resolution.`,
            n: 1,
            size,
            quality: 'standard',
            style,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          const errMsg = errData.error?.message || `OpenAI Image API returned HTTP ${response.status}`;
          logger.warn(`[ImageService] OpenAI image generation failed: ${errMsg}. Using diagram fallback.`);
          return generateDiagramFallback({ title, concept: concept || prompt });
        }

        const data = await response.json();
        const imageUrl = data.data?.[0]?.url;
        const revisedPrompt = data.data?.[0]?.revised_prompt;

        return {
          success: true,
          isDiagramFallback: false,
          type: 'image',
          imageUrl,
          revisedPrompt,
          provider: 'openai',
          model: capabilities.defaultModel,
        };
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        logger.warn(`[ImageService] Network/timeout during image generation: ${fetchErr.message}. Using diagram fallback.`);
        return generateDiagramFallback({ title, concept: concept || prompt });
      }
    }

    return generateDiagramFallback({ title, concept: concept || prompt });
  } catch (error) {
    if (error.code === 'CONFIGURATION_REQUIRED' || error.statusCode === 400) {
      // User has no BYOK key configured; return diagram fallback gracefully
      return generateDiagramFallback({ title, concept: concept || prompt });
    }

    const normalized = normalizeAIError(error, { provider: 'unknown' });
    logger.error(`[ImageService] Unexpected error: ${normalized.message}`);
    return generateDiagramFallback({ title, concept: concept || prompt });
  }
}

