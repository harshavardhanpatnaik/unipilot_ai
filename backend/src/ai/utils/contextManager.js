/**
 * Context Window Manager Utility
 * Handles token estimation, chunking, and safe truncation for LLM prompts.
 */

// Approximate characters per token for English academic prose
const CHARS_PER_TOKEN = 4;

// Default context window limits per model family (Nov 2026 Free-Tier Edition)
const MODEL_CONTEXT_LIMITS = Object.freeze({
  'gemini-3.8-flash': 1000000,
  'gemini-3.6-flash': 1000000,
  'gemini-3.5-flash-lite': 1000000,
  'gemma-4-27b-it': 128000,
  'llama-3.3-70b-versatile': 128000,
  'llama-3.1-8b-instant': 128000,
  'meta-llama/llama-4-scout-17b-16e-instruct': 128000,
  'google/gemma-4-26b-a4b-it:free': 128000,
  'nvidia/nemotron-3.5-super-vl:free': 1000000,
  'nvidia/nemotron-3.5-lightning:free': 128000,
  'inclusionai/ling-3.2-flash:free': 128000,
  'gpt-4o-mini': 128000,
  'gpt-4o': 128000,
  'claude-3-5-sonnet-20241022': 200000,
  'claude-3-5-haiku-20241022': 200000,
  'default': 32000,
});

/**
 * Estimates the token count for a string.
 * @param {string} text
 * @returns {number}
 */
export function estimateTokens(text) {
  if (!text || typeof text !== 'string') return 0;
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

/**
 * Returns the maximum token capacity for a given model identifier.
 * @param {string} modelId
 * @returns {number}
 */
export function getModelContextLimit(modelId) {
  return MODEL_CONTEXT_LIMITS[modelId] || MODEL_CONTEXT_LIMITS['default'];
}

/**
 * Checks whether the text fits within the model's token limit with a reserved margin.
 * @param {string} text
 * @param {string} modelId
 * @param {number} [reserveTokens=2000]
 * @returns {boolean}
 */
export function fitsInContextWindow(text, modelId, reserveTokens = 2000) {
  const estimated = estimateTokens(text);
  const limit = getModelContextLimit(modelId);
  return estimated + reserveTokens <= limit;
}

/**
 * Truncates text safely to fit within a designated token budget.
 * Preserves initial content or cuts at paragraph boundaries where possible.
 * @param {string} text
 * @param {number} maxTokens
 * @returns {{ text: string, truncated: boolean, estimatedTokens: number }}
 */
export function truncateToTokenLimit(text, maxTokens) {
  if (!text || typeof text !== 'string') {
    return { text: '', truncated: false, estimatedTokens: 0 };
  }

  const currentEstimated = estimateTokens(text);
  if (currentEstimated <= maxTokens) {
    return { text, truncated: false, estimatedTokens: currentEstimated };
  }

  const maxChars = maxTokens * CHARS_PER_TOKEN;
  let truncatedText = text.slice(0, maxChars);

  // Try to find the last clean paragraph break or sentence break
  const lastParagraph = truncatedText.lastIndexOf('\n\n');
  if (lastParagraph > maxChars * 0.75) {
    truncatedText = truncatedText.slice(0, lastParagraph);
  } else {
    const lastSentence = truncatedText.lastIndexOf('. ');
    if (lastSentence > maxChars * 0.75) {
      truncatedText = truncatedText.slice(0, lastSentence + 1);
    }
  }

  truncatedText += '\n\n[...Content truncated to fit within model context budget...]';

  return {
    text: truncatedText,
    truncated: true,
    estimatedTokens: estimateTokens(truncatedText),
  };
}

export default {
  estimateTokens,
  getModelContextLimit,
  fitsInContextWindow,
  truncateToTokenLimit,
};
