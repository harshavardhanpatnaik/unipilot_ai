import { createChatModel } from '../../ai/llm/llmFactory.js';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { IMAGE_ENHANCEMENT_PROMPT } from '../../ai/prompts/promptTemplates.js';
import { extractJsonFromText, validateEnhancedPrompt } from '../../ai/parsers/structuredParser.js';
import logger from '../../utils/logger.js';

/**
 * Image Prompt Enhancement Service
 *
 * Implements Phase 2 Task 3:
 * Transforms concise or simple user visual requests into rich, descriptive prompts
 * optimized for high-end text-to-image models (Google Flow / ImageFX / Imagen).
 *
 * Grounding & Fidelity Rules:
 * - Faithfully preserves the student's core subject and conceptual intent.
 * - Enriches lighting, environment, composition, textures, depth, and color palette.
 * - Never adds arbitrary text, watermark keywords, or unrelated objects.
 */

/**
 * Enhances a user image prompt using the student's BYOK LLM.
 *
 * @param {string} userPrompt - Original user visual prompt
 * @param {string} [context=''] - Relevant academic or conversation context (lecture notes or previous visual subject)
 * @param {string|import('mongoose').Types.ObjectId} [userId=null] - Authenticated student ID
 * @param {object} [options={}] - Options (e.g. injectedModel for testing)
 * @returns {Promise<{ originalPrompt: string, enhancedPrompt: string, provider: string, model: string, style: string, aspectRatio: string }>}
 */
export async function enhanceImagePrompt(userPrompt, context = '', userId = null, options = {}) {
  if (!userPrompt || typeof userPrompt !== 'string' || !userPrompt.trim()) {
    return {
      originalPrompt: '',
      enhancedPrompt: '',
      provider: 'none',
      model: 'none',
      style: 'cinematic',
      aspectRatio: '16:9',
    };
  }

  const cleanPrompt = userPrompt.trim();

  // If a model is available (BYOK or injected), execute LLM prompt enhancement
  try {
    const model =
      options.injectedModel ||
      (userId ? await createChatModel(userId, { temperature: 0.6, timeoutMs: 25000 }) : null);

    if (model) {
      const formattedPrompt = IMAGE_ENHANCEMENT_PROMPT
        .replace('{userPrompt}', cleanPrompt)
        .replace('{context}', context ? context.slice(0, 1000) : 'None provided.');

      const messages = [
        new SystemMessage(
          'You are a professional visual prompt engineer for academic and technical generative imagery. Output strictly valid JSON with no markdown formatting.'
        ),
        new HumanMessage(formattedPrompt),
      ];

      const response = await model.invoke(messages);
      const rawText = typeof response === 'string' ? response : response?.content || '';

      const parsed = extractJsonFromText(rawText);
      const validated = validateEnhancedPrompt(parsed);

      validated.originalPrompt = cleanPrompt;
      validated.provider = model.providerId || model.provider || 'byok';
      validated.model = model.selectedModel || model.modelName || 'active_model';

      return validated;
    }
  } catch (err) {
    logger.warn(`[PromptEnhancerService] LLM prompt enhancement failed: ${err.message}. Engaging rule-based enhancer fallback.`);
  }

  // Fallback: Rule-based visual prompt enhancement
  const ruleEnhanced = generateRuleBasedEnhancement(cleanPrompt, context);

  return {
    originalPrompt: cleanPrompt,
    enhancedPrompt: ruleEnhanced.enhancedPrompt,
    provider: 'rule_based_fallback',
    model: 'heuristic',
    style: ruleEnhanced.style,
    aspectRatio: '16:9',
  };
}

/**
 * Deterministic rule-based prompt enhancer when LLM inference is unavailable.
 * Ensures the enhanced prompt is descriptive, aesthetic, and faithful to original intent.
 */
function generateRuleBasedEnhancement(prompt, context = '') {
  const isDiagram = /diagram|flowchart|architecture|system|structure|schematic/i.test(prompt);
  const isNature = /nature|forest|ocean|space|planet|water\s+cycle|ecosystem|cell/i.test(prompt);
  const isCity = /city|metropolis|urban|building|skyline|futuristic/i.test(prompt);

  let style = 'cinematic';
  let details = '';

  if (isDiagram) {
    style = 'technical_illustration';
    details =
      'Crisp technical diagram with clean directional connectors, labeled modular components, balanced isometric perspective, refined academic schematic styling, clear hierarchy, high visual fidelity, soft ambient lighting on a deep neutral slate background.';
  } else if (isNature) {
    style = 'photorealistic';
    details =
      'Highly detailed realistic composition with authentic organic textures, soft golden atmospheric lighting, depth of field, vivid natural color harmonies, and intricate structural clarity.';
  } else if (isCity) {
    style = 'cinematic';
    details =
      'Wide-angle cinematic perspective with soaring architectural geometry, atmospheric depth, balanced volumetric lighting, nuanced reflections, and intricate environmental surface details.';
  } else {
    details =
      'Carefully composed visual depiction with balanced focal hierarchy, authentic materials, natural lighting gradients, crisp textural resolution, and harmonious color composition.';
  }

  const enhanced = `${prompt.replace(/^(?:generate|create|draw|make|show)\s+(?:an?\s+)?(?:image|picture|diagram|wallpaper|illustration)\s+(?:of|for)?/i, '').trim() || prompt}, ${details}`;

  return {
    enhancedPrompt: enhanced,
    style,
  };
}

export default {
  enhanceImagePrompt,
};
