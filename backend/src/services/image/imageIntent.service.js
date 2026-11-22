import { createChatModel } from '../../ai/llm/llmFactory.js';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { IMAGE_INTENT_PROMPT } from '../../ai/prompts/promptTemplates.js';
import { extractJsonFromText, validateImageIntent } from '../../ai/parsers/structuredParser.js';
import logger from '../../utils/logger.js';

/**
 * Intelligent Image Intent Detection Service
 *
 * Implements Phase 2 Task 2:
 * Accurately classifies user chat messages into:
 * - NORMAL_CHAT: Academic, conceptual, code, or conversational queries (including questions *about* images)
 * - IMAGE_GENERATION: Requests to generate, create, draw, visualize, or render a new picture/visual/diagram
 * - IMAGE_EDITING_OR_FOLLOW_UP: Requests to adjust, modify, re-style, or produce a variation of an earlier visual
 *
 * PERFORMANCE OPTIMIZATION:
 * Applies a fast-path negative filter for obvious text/code questions (e.g. "What is an OS?", "Explain ML")
 * to avoid unnecessary LLM calls and latency for ordinary chat.
 */

// Regular expression matching any words indicating visual, artistic, or image-generation context
const VISUAL_TRIGGER_REGEX =
  /\b(image|images|picture|pictures|photo|photos|photograph|draw|drawing|paint|painting|render|rendering|illustration|illustrate|sketch|sketching|visualize|visualization|diagram|wallpaper|artwork|graphic|poster|banner|logo|portrait|landscape|color|colour|brighter|darker|contrast|lighting|background|variation|variations|re-style|restyle|zoom|palette|aspect\s+ratio)\b/i;

// Regular expression matching clear follow-up image modification requests
const EDIT_FOLLOW_UP_REGEX =
  /^(?:make\s+(?:it|the\s+(?:previous\s+)?image|the\s+picture)|change\s+(?:its|the)\s+(?:background|color|colour|style|lighting|theme)|generate\s+another\s+variation|adjust\s+the\s+(?:lighting|color|contrast)|zoom\s+in|increase\s+contrast|re-?color)/i;

/**
 * Detects the intent of a user message.
 *
 * @param {string} query - The student's message
 * @param {Array<object>} [conversationHistory=[]] - Recent conversation messages
 * @param {string|import('mongoose').Types.ObjectId} [userId=null] - Authenticated user ID for BYOK resolution
 * @param {object} [options={}] - Options (e.g. injectedModel for testing)
 * @returns {Promise<{ intent: 'NORMAL_CHAT'|'IMAGE_GENERATION'|'IMAGE_EDITING_OR_FOLLOW_UP', confidence: number, subject: string, reason: string }>}
 */
export async function detectImageIntent(query, conversationHistory = [], userId = null, options = {}) {
  if (!query || typeof query !== 'string' || !query.trim()) {
    return {
      intent: 'NORMAL_CHAT',
      confidence: 1.0,
      subject: '',
      reason: 'Empty or non-string query.',
    };
  }

  const cleanQuery = query.trim();

  // Check if conversation history has an active or previous image job
  const hasPreviousImageInHistory =
    Array.isArray(conversationHistory) && conversationHistory.some((m) => m.imageJobId);

  // 1. FAST-PATH: If query contains ZERO visual terms AND there is no previous image in history,
  // it is definitively NORMAL_CHAT. Avoids adding latency or burning BYOK tokens on ordinary academic questions.
  if (!VISUAL_TRIGGER_REGEX.test(cleanQuery) && !hasPreviousImageInHistory) {
    return {
      intent: 'NORMAL_CHAT',
      confidence: 1.0,
      subject: cleanQuery.slice(0, 60),
      reason: 'Fast-path: Query contains no visual, graphic, or image generation keywords.',
    };
  }

  // 2. Format conversation context summary for ambiguous queries
  const recentExchanges = (conversationHistory || [])
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Assistant'}: ${(m.content || '').slice(0, 120)}`)
    .join('\n');

  // 3. If a model can be resolved (BYOK configured or injected), use the LLM for nuanced classification
  try {
    const model =
      options.injectedModel ||
      (userId ? await createChatModel(userId, { temperature: 0.1, timeoutMs: 15000 }) : null);

    if (model) {
      const prompt = IMAGE_INTENT_PROMPT
        .replace('{query}', cleanQuery)
        .replace('{conversationContext}', recentExchanges || 'No previous context.');

      const messages = [
        new SystemMessage('You are a strict, conservative JSON-only intent classifier for an academic AI platform. Return only valid JSON.'),
        new HumanMessage(prompt),
      ];

      const response = await model.invoke(messages);
      const rawText = typeof response === 'string' ? response : response?.content || '';

      const parsed = extractJsonFromText(rawText);
      const validated = validateImageIntent(parsed);

      // Ensure subject is populated
      if (!validated.subject) {
        validated.subject = cleanQuery.slice(0, 60);
      }

      return validated;
    }
  } catch (err) {
    logger.warn(`[ImageIntentService] LLM intent classification failed: ${err.message}. Engaging conservative heuristic fallback.`);
  }

  // 4. CONSERVATIVE HEURISTIC FALLBACK (when LLM is unconfigured, times out, or fails):
  // Check if it's an educational question ABOUT images (e.g. "Explain how image generation works")
  const isQuestionAboutImages =
    /^(?:explain|what\s+is|what\s+are|how\s+does|how\s+do|why\s+is|why\s+do|describe|discuss|compare|write\s+a)\b/i.test(cleanQuery);

  if (isQuestionAboutImages) {
    return {
      intent: 'NORMAL_CHAT',
      confidence: 0.9,
      subject: cleanQuery.slice(0, 60),
      reason: 'Heuristic: Educational question inquiring about image concepts, not requesting generation.',
    };
  }

  // Check if it matches an edit/follow-up pattern
  if (EDIT_FOLLOW_UP_REGEX.test(cleanQuery)) {
    return {
      intent: 'IMAGE_EDITING_OR_FOLLOW_UP',
      confidence: 0.85,
      subject: cleanQuery.slice(0, 60),
      reason: 'Heuristic: Matches image modification request pattern.',
    };
  }

  // Check if it explicitly requests visual generation
  const isExplicitGeneration =
    /^(?:generate|create|draw|make|render|visualize|show\s+me)\s+(?:an?\s+)?(?:image|picture|diagram|wallpaper|illustration|figure|visual)\b/i.test(cleanQuery);

  if (isExplicitGeneration) {
    return {
      intent: 'IMAGE_GENERATION',
      confidence: 0.9,
      subject: cleanQuery.replace(/^(?:generate|create|draw|make|render|visualize|show\s+me)\s+(?:an?\s+)?(?:image|picture|diagram|wallpaper|illustration|figure|visual)\s+(?:of|for)?/i, '').trim() || cleanQuery,
      reason: 'Heuristic: Explicit imperative request to generate a visual deliverable.',
    };
  }

  // Default conservative fallback: Normal academic chat
  return {
    intent: 'NORMAL_CHAT',
    confidence: 0.7,
    subject: cleanQuery.slice(0, 60),
    reason: 'Conservative fallback: Ambiguous query defaulted to normal chat to prevent accidental image job triggering.',
  };
}

export default {
  detectImageIntent,
};
