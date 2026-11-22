import { resolveUserDecryptedKey } from '../../services/llm.service.js';
import { BYOKChatModel } from './byokChatModel.js';
import AppError from '../../utils/AppError.js';

/**
 * Shared LLM Factory
 *
 * MANDATORY BYOK ENFORCEMENT (prompts/AI_AGENT_DESIGN.md §2):
 * 1. Every model instance is initialized using the authenticated student's own BYOK configuration.
 * 2. Never accepts API keys from client requests.
 * 3. Never uses developer-owned shared fallback keys.
 * 4. Fails clearly with CONFIGURATION_REQUIRED if no key is configured.
 */

/**
 * Creates an initialized chat model client for the authenticated student.
 * @param {string|import('mongoose').Types.ObjectId} userId - Authenticated user ID
 * @param {object} [options={}]
 * @param {string} [options.providerId] - Optional preferred provider override
 * @param {string} [options.modelId] - Optional model override
 * @param {number} [options.temperature=0.3]
 * @param {number} [options.timeoutMs=30000]
 * @returns {Promise<BYOKChatModel>}
 */
export async function createChatModel(userId, options = {}) {
  if (!userId) {
    throw AppError.unauthorized('Authenticated user context is required to initialize an AI model.');
  }

  // Resolve student's encrypted key and decrypt only in memory for this session
  const credentials = await resolveUserDecryptedKey(userId, options.providerId);

  const model = new BYOKChatModel({
    providerId: credentials.providerId,
    selectedModel: options.modelId || credentials.selectedModel,
    apiKey: credentials.apiKey,
    temperature: options.temperature !== undefined ? options.temperature : 0.3,
    timeoutMs: options.timeoutMs || 30000,
  });
  model.userId = userId.toString();

  return model;
}

export default {
  createChatModel,
};

