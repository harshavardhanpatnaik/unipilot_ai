import GeminiAdapter from './GeminiAdapter.js';
import GroqAdapter from './GroqAdapter.js';
import OpenRouterAdapter from './OpenRouterAdapter.js';
import OpenAIAdapter from './OpenAIAdapter.js';
import AnthropicAdapter from './AnthropicAdapter.js';
import AppError from '../../../utils/AppError.js';

const adapters = {
  gemini: new GeminiAdapter(),
  groq: new GroqAdapter(),
  openrouter: new OpenRouterAdapter(),
  openai: new OpenAIAdapter(),
  anthropic: new AnthropicAdapter(),
};

/**
 * Retrieves the adapter instance for a given provider ID.
 * @param {string} providerId
 * @returns {import('./BaseAdapter').BaseAdapter}
 */
export function getProviderAdapter(providerId) {
  const adapter = adapters[providerId];
  if (!adapter) {
    throw AppError.badRequest(`Unsupported LLM provider: "${providerId}".`);
  }
  return adapter;
}

export default {
  getProviderAdapter,
};

