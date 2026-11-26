import { createChatModel } from '../../ai/llm/llmFactory.js';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { IMAGE_ENHANCEMENT_PROMPT } from '../../ai/prompts/promptTemplates.js';
import { extractJsonFromText, validateEnhancedPrompt } from '../../ai/parsers/structuredParser.js';
import User from '../../models/user.model.js';
import logger from '../../utils/logger.js';

/**
 * Image Prompt Enhancement & Context-Aware Polishing Service
 *
 * Combines:
 * - Raw user visual request
 * - Recent conversation messages (last 6 messages for topic resolution)
 * - Persistent per-user imageInstructions (learned style preferences)
 */
export async function enhanceImagePrompt(userPrompt, context = '', userId = null, options = {}) {
  if (!userPrompt || typeof userPrompt !== 'string' || !userPrompt.trim()) {
    return {
      originalPrompt: '',
      enhancedPrompt: '',
      polishedPrompt: '',
      appliedInstructions: '',
      provider: 'none',
      model: 'none',
      style: 'cinematic',
      aspectRatio: '16:9',
    };
  }

  const cleanPrompt = userPrompt.trim();

  // Resolve persistent user imageInstructions if not explicitly supplied
  let imageInstructions = typeof options.imageInstructions === 'string' ? options.imageInstructions.trim() : '';
  if (!imageInstructions && userId && options.imageInstructions === undefined) {
    try {
      const userDoc = await User.findById(userId).select('imageInstructions');
      imageInstructions = userDoc?.imageInstructions?.trim() || '';
    } catch {
      // Non-fatal
    }
  }

  // Format recent conversation context (last 6 messages)
  let recentContextText = '';
  if (Array.isArray(options.recentMessages) && options.recentMessages.length > 0) {
    recentContextText = options.recentMessages
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Student' : 'Assistant'}: ${(m.content || '').slice(0, 220)}`)
      .join('\n');
  }

  const combinedContext = [
    context ? `Academic Grounding:\n${context.slice(0, 800)}` : '',
    recentContextText ? `Recent Conversation Topic:\n${recentContextText}` : '',
    imageInstructions ? `Saved User Image Style Instructions (MUST APPLY):\n${imageInstructions}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  // Execute LLM two-stage prompt polishing if a model is available
  try {
    const model =
      options.injectedModel ||
      (userId ? await createChatModel(userId, { temperature: 0.5, timeoutMs: 25000 }) : null);

    if (model) {
      const formattedPrompt = IMAGE_ENHANCEMENT_PROMPT
        .replace('{userPrompt}', cleanPrompt)
        .replace('{context}', combinedContext || 'None provided.');

      const messages = [
        new SystemMessage(
          'You are an expert visual Prompt Polisher for an academic AI Image Studio. Combine the student\'s raw request, the recent conversation topic (if the request says "this" or is brief), and the student\'s saved Image Style Instructions into a crisp, detailed, high-clarity image prompt. Choose a smart aspectRatio ("16:9" for diagrams/landscapes, "1:1" for icons/concepts, "3:4" for infographics) unless specified. Output strictly valid JSON with no markdown formatting.'
        ),
        new HumanMessage(formattedPrompt),
      ];

      const response = await model.invoke(messages);
      const rawText = typeof response === 'string' ? response : response?.content || '';

      const parsed = extractJsonFromText(rawText);
      const validated = validateEnhancedPrompt(parsed);

      validated.originalPrompt = cleanPrompt;
      validated.polishedPrompt = validated.enhancedPrompt;
      validated.appliedInstructions = imageInstructions;
      validated.provider = model.providerId || model.provider || 'byok';
      validated.model = model.selectedModel || model.modelName || 'active_model';

      return validated;
    }
  } catch (err) {
    logger.warn(`[PromptEnhancerService] LLM prompt enhancement failed: ${err.message}. Engaging rule-based enhancer fallback.`);
  }

  // Fallback: Rule-based visual prompt enhancement
  const ruleEnhanced = generateRuleBasedEnhancement(cleanPrompt, combinedContext, imageInstructions);

  return {
    originalPrompt: cleanPrompt,
    enhancedPrompt: ruleEnhanced.enhancedPrompt,
    polishedPrompt: ruleEnhanced.enhancedPrompt,
    appliedInstructions: imageInstructions,
    provider: 'rule_based_fallback',
    model: 'heuristic',
    style: ruleEnhanced.style,
    aspectRatio: ruleEnhanced.aspectRatio,
  };
}

function generateRuleBasedEnhancement(prompt, context = '', imageInstructions = '') {
  const isDiagram = /diagram|flowchart|architecture|system|structure|schematic|function/i.test(prompt);
  const isInfographic = /infographic|poster|timeline|summary\s+chart/i.test(prompt);
  const isIcon = /icon|badge|logo|emblem/i.test(prompt);
  const isNature = /nature|forest|ocean|space|planet|water\s+cycle|ecosystem|cell/i.test(prompt);
  const isCity = /city|metropolis|urban|building|skyline|futuristic/i.test(prompt);

  let style = 'cinematic';
  let aspectRatio = '16:9';
  let details = '';

  if (isInfographic) {
    style = 'infographic';
    aspectRatio = '3:4';
    details = 'Clean vertical academic infographic with clear visual hierarchy, crisp section dividers, and legible typography.';
  } else if (isIcon) {
    style = 'minimal_icon';
    aspectRatio = '1:1';
    details = 'Centered minimalist 3D/vector academic icon with soft studio lighting and clean silhouette.';
  } else if (isDiagram) {
    style = 'technical_illustration';
    aspectRatio = '16:9';
    details =
      'Crisp technical diagram with clean directional connectors, labeled modular components, clear hierarchy, high visual fidelity, soft ambient lighting.';
  } else if (isNature) {
    style = 'photorealistic';
    details =
      'Highly detailed realistic composition with authentic organic textures, soft golden atmospheric lighting, depth of field, and structural clarity.';
  } else if (isCity) {
    style = 'cinematic';
    details =
      'Wide-angle cinematic perspective with soaring architectural geometry, atmospheric depth, and balanced volumetric lighting.';
  } else {
    details =
      'Carefully composed visual depiction with balanced focal hierarchy, authentic materials, natural lighting gradients, and harmonious color composition.';
  }

  const baseSubject =
    prompt
      .replace(/^(?:generate|create|draw|make|show)\s+(?:an?\s+)?(?:image|picture|diagram|wallpaper|illustration)\s+(?:of|for)?/i, '')
      .trim() || prompt;

  const parts = [baseSubject, details];
  if (imageInstructions) {
    parts.push(`Style preferences: ${imageInstructions}`);
  }

  return {
    enhancedPrompt: parts.join('. '),
    style,
    aspectRatio,
  };
}

export default {
  enhanceImagePrompt,
};
