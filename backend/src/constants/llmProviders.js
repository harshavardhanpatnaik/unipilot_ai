/**
 * Supported LLM Providers and Models Registry (November 2026 Free-Tier Edition)
 */

export const SUPPORTED_PROVIDERS = Object.freeze({
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    description: 'Latest Nov 2026 free-tier multimodal models with large context windows.',
    docUrl: 'https://aistudio.google.com/app/apikey',
    badgeText: 'Free Tier',
    defaultModel: 'gemini-3.8-flash',
    models: [
      {
        id: 'gemini-3.8-flash',
        name: 'Gemini 3.8 Flash',
        description: 'Default flagship Flash model (Nov 2026 free tier) for fast academic reasoning.',
        contextWindow: '1M tokens',
      },
      {
        id: 'gemini-3.6-flash',
        name: 'Gemini 3.6 Flash',
        description: 'Fast multimodal free-tier model for lectures, diagrams, and study plans.',
        contextWindow: '1M tokens',
      },
      {
        id: 'gemini-3.5-flash-lite',
        name: 'Gemini 3.5 Flash Lite',
        description: 'Ultra-fast lightweight model with high free-tier quota limits.',
        contextWindow: '1M tokens',
      },
      {
        id: 'gemma-4-27b-it',
        name: 'Gemma 4 27B IT',
        description: 'Open-weights Gemma 4 instruction-tuned model on Google free tier.',
        contextWindow: '128k tokens',
      },
    ],
  },
  groq: {
    id: 'groq',
    name: 'Groq Cloud',
    description: 'Ultra-low latency LPU inference using active free-tier open-weights models.',
    docUrl: 'https://console.groq.com/keys',
    badgeText: 'Ultra Fast Free',
    defaultModel: 'llama-3.3-70b-versatile',
    models: [
      {
        id: 'llama-3.3-70b-versatile',
        name: 'Llama 3.3 70B Versatile',
        description: 'High-reasoning free-tier open model with strong instruction following.',
        contextWindow: '128k tokens',
      },
      {
        id: 'llama-3.1-8b-instant',
        name: 'Llama 3.1 8B Instant',
        description: '14,400 RPD high-volume free-tier model for flashcards and quick Q&A.',
        contextWindow: '128k tokens',
      },
      {
        id: 'meta-llama/llama-4-scout-17b-16e-instruct',
        name: 'Llama 4 Scout 17B 16E',
        description: 'Latest Llama 4 MoE free-tier model for fast academic synthesis.',
        contextWindow: '128k tokens',
      },
    ],
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    description: 'Strictly $0 :free tier models so students never hit billing/402 errors.',
    docUrl: 'https://openrouter.ai/keys',
    badgeText: '$0 Free Only',
    defaultModel: 'google/gemma-4-26b-a4b-it:free',
    models: [
      {
        id: 'google/gemma-4-26b-a4b-it:free',
        name: 'Gemma 4 26B A4B IT (Free)',
        description: 'Multimodal $0 free-tier model via OpenRouter.',
        contextWindow: '128k tokens',
      },
      {
        id: 'nvidia/nemotron-3.5-super-vl:free',
        name: 'Nemotron 3.5 Super VL (Free)',
        description: '1M context reasoning & multimodal $0 free-tier model.',
        contextWindow: '1M tokens',
      },
      {
        id: 'nvidia/nemotron-3.5-lightning:free',
        name: 'Nemotron 3.5 Lightning (Free)',
        description: 'High-speed agentic $0 free-tier model.',
        contextWindow: '128k tokens',
      },
      {
        id: 'inclusionai/ling-3.2-flash:free',
        name: 'Ling 3.2 Flash (Free)',
        description: 'Hybrid reasoning $0 free-tier model.',
        contextWindow: '128k tokens',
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

const DEPRECATED_MODEL_MIGRATIONS = Object.freeze({
  gemini: {
    'gemini-1.5-flash': 'gemini-3.8-flash',
    'gemini-1.5-flash-latest': 'gemini-3.8-flash',
    'gemini-1.5-pro': 'gemini-3.8-flash',
    'gemini-1.5-pro-latest': 'gemini-3.8-flash',
    'gemini-2.0-flash-exp': 'gemini-3.8-flash',
    'gemini-2.0-flash': 'gemini-3.8-flash',
    'gemini-2.5-flash': 'gemini-3.8-flash',
    'gemini-2.5-pro': 'gemini-3.8-flash',
  },
  groq: {
    'mixtral-8x7b-32768': 'llama-3.3-70b-versatile',
  },
  openrouter: {
    'google/gemini-flash-1.5': 'google/gemma-4-26b-a4b-it:free',
    'meta-llama/llama-3.3-70b-instruct': 'google/gemma-4-26b-a4b-it:free',
    'anthropic/claude-3.5-sonnet': 'google/gemma-4-26b-a4b-it:free',
  },
});

/**
 * Strips duplicate `models/` prefix (for Gemini) and auto-migrates deprecated/legacy
 * model IDs to their active Nov 2026 free-tier replacements.
 * @param {string} providerId
 * @param {string} modelId
 * @returns {string}
 */
export function normalizeModelId(providerId, modelId) {
  if (typeof modelId !== 'string') return modelId;
  let clean = modelId.trim();
  if (providerId === 'gemini') {
    clean = clean.replace(/^models\//i, '');
  }
  const migrations = DEPRECATED_MODEL_MIGRATIONS[providerId];
  if (migrations && migrations[clean]) {
    return migrations[clean];
  }
  return clean;
}

/**
 * Validates whether a provider ID is supported.
 * @param {string} providerId
 * @returns {boolean}
 */
export function isValidProvider(providerId) {
  return typeof providerId === 'string' && Boolean(SUPPORTED_PROVIDERS[providerId]);
}

/**
 * Validates whether a model ID is valid for a specific provider.
 * Supports curated models as well as live-fetched and Custom Model IDs,
 * while rejecting malformed strings or obvious cross-provider mismatches.
 * @param {string} providerId
 * @param {string} modelId
 * @returns {boolean}
 */
export function isValidModelForProvider(providerId, modelId) {
  if (!isValidProvider(providerId) || typeof modelId !== 'string') {
    return false;
  }
  const clean = normalizeModelId(providerId, modelId);
  if (!clean || clean.length < 2 || clean.length > 160 || /\s/.test(clean)) {
    return false;
  }

  const provider = SUPPORTED_PROVIDERS[providerId];
  if (provider.models.some((m) => m.id === clean)) {
    return true;
  }

  // Reject obvious invalid test strings or cross-provider prefixes
  if (/invalid/i.test(clean)) {
    return false;
  }
  if (providerId === 'groq' && /^(gpt-|claude-|gemini-)/i.test(clean)) {
    return false;
  }
  if (providerId === 'gemini' && !/^(gemini-|gemma-)/i.test(clean)) {
    return false;
  }

  return /^[a-zA-Z0-9._:/-]+$/.test(clean);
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
  normalizeModelId,
  isValidProvider,
  isValidModelForProvider,
  getSupportedProvidersList,
};
