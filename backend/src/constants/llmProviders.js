/**
 * Supported LLM Providers and Models Registry
 * Follows prompts/TECH_STACK.md §3, prompts/DATABASE_SCHEMA.md §2.B, and phase_prompts/PHASE_04_BYOK_INTEGRATION.md
 */

export const SUPPORTED_PROVIDERS = Object.freeze({
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    description: 'Fast multimodal models with generous free tier and large context windows.',
    docUrl: 'https://aistudio.google.com/app/apikey',
    badgeText: 'Free Tier Available',
    defaultModel: 'gemini-1.5-flash',
    models: [
      {
        id: 'gemini-1.5-flash',
        name: 'Gemini 1.5 Flash',
        description: 'High-speed, cost-effective multimodal model for academic queries.',
        contextWindow: '1M tokens',
      },
      {
        id: 'gemini-1.5-pro',
        name: 'Gemini 1.5 Pro',
        description: 'Advanced reasoning and comprehensive multimodal analysis.',
        contextWindow: '2M tokens',
      },
      {
        id: 'gemini-2.0-flash-exp',
        name: 'Gemini 2.0 Flash (Experimental)',
        description: 'Next-generation low-latency model.',
        contextWindow: '1M tokens',
      },
    ],
  },
  groq: {
    id: 'groq',
    name: 'Groq Cloud',
    description: 'Ultra-low latency inference on custom LPU silicon using open-weights models.',
    docUrl: 'https://console.groq.com/keys',
    badgeText: 'Ultra Fast',
    defaultModel: 'llama-3.3-70b-versatile',
    models: [
      {
        id: 'llama-3.3-70b-versatile',
        name: 'Llama 3.3 70B Versatile',
        description: 'Flagship open model with strong reasoning and instruction following.',
        contextWindow: '128k tokens',
      },
      {
        id: 'llama-3.1-8b-instant',
        name: 'Llama 3.1 8B Instant',
        description: 'Super-fast lightweight model for flashcards and quick explanations.',
        contextWindow: '128k tokens',
      },
      {
        id: 'mixtral-8x7b-32768',
        name: 'Mixtral 8x7B (32k)',
        description: 'High-capacity mixture-of-experts model.',
        contextWindow: '32k tokens',
      },
    ],
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    description: 'Unified API gateway supporting hundreds of LLMs with pay-as-you-go billing.',
    docUrl: 'https://openrouter.ai/keys',
    badgeText: 'Universal Gateway',
    defaultModel: 'google/gemini-flash-1.5',
    models: [
      {
        id: 'google/gemini-flash-1.5',
        name: 'Gemini Flash 1.5 (via OpenRouter)',
        description: 'Google Gemini Flash via OpenRouter routing.',
        contextWindow: '1M tokens',
      },
      {
        id: 'meta-llama/llama-3.3-70b-instruct',
        name: 'Llama 3.3 70B Instruct (via OpenRouter)',
        description: 'Open-weights flagship hosted by top cloud providers.',
        contextWindow: '128k tokens',
      },
      {
        id: 'anthropic/claude-3.5-sonnet',
        name: 'Claude 3.5 Sonnet (via OpenRouter)',
        description: 'Anthropic flagship reasoning model via OpenRouter.',
        contextWindow: '200k tokens',
      },
    ],
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    description: 'Industry-standard GPT models with structured outputs and high reliability.',
    docUrl: 'https://platform.openai.com/api-keys',
    badgeText: 'Standard',
    defaultModel: 'gpt-4o-mini',
    models: [
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        description: 'Fast, affordable intelligence for study plan generation and quizzes.',
        contextWindow: '128k tokens',
      },
      {
        id: 'gpt-4o',
        name: 'GPT-4o',
        description: 'High-intelligence multimodal model for complex problem solving.',
        contextWindow: '128k tokens',
      },
    ],
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic',
    description: 'Claude models recognized for exceptional nuanced reasoning and safety.',
    docUrl: 'https://console.anthropic.com/settings/keys',
    badgeText: 'Nuanced Reasoning',
    defaultModel: 'claude-3-5-sonnet-20241022',
    models: [
      {
        id: 'claude-3-5-sonnet-20241022',
        name: 'Claude 3.5 Sonnet',
        description: 'Top-tier code and analytical comprehension for university-level topics.',
        contextWindow: '200k tokens',
      },
      {
        id: 'claude-3-5-haiku-20241022',
        name: 'Claude 3.5 Haiku',
        description: 'Lightning-fast compact model with near-frontier performance.',
        contextWindow: '200k tokens',
      },
    ],
  },
});

export const PROVIDER_IDS = Object.keys(SUPPORTED_PROVIDERS);

/**
 * Validates whether a provider ID is supported.
 * @param {string} providerId
 * @returns {boolean}
 */
export function isValidProvider(providerId) {
  return typeof providerId === 'string' && Boolean(SUPPORTED_PROVIDERS[providerId]);
}

/**
 * Validates whether a model is supported for a specific provider.
 * @param {string} providerId
 * @param {string} modelId
 * @returns {boolean}
 */
export function isValidModelForProvider(providerId, modelId) {
  if (!isValidProvider(providerId) || typeof modelId !== 'string') {
    return false;
  }
  const provider = SUPPORTED_PROVIDERS[providerId];
  return provider.models.some((m) => m.id === modelId);
}

/**
 * Returns safe metadata list of all supported providers.
 * @returns {Array<object>}
 */
export function getSupportedProvidersList() {
  return Object.values(SUPPORTED_PROVIDERS).map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    docUrl: p.docUrl,
    badgeText: p.badgeText,
    defaultModel: p.defaultModel,
    models: p.models,
  }));
}

export default {
  SUPPORTED_PROVIDERS,
  PROVIDER_IDS,
  isValidProvider,
  isValidModelForProvider,
  getSupportedProvidersList,
};

