import LLMConfiguration from '../models/llmConfiguration.model.js';
import {
  SUPPORTED_PROVIDERS,
  normalizeModelId,
  isValidProvider,
  isValidModelForProvider,
  getSupportedProvidersList,
} from '../constants/llmProviders.js';
import { encryptApiKey, decryptApiKey, maskApiKey } from '../utils/encryption.js';
import { getProviderAdapter } from './llm/adapters/index.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * BYOK LLM Configuration Service
 *
 * Enforces per-student credential management, server-side encryption at rest,
 * and isolated credential lifecycle.
 */

/**
 * Returns the list of all supported LLM providers and their models.
 */
export function listSupportedProviders() {
  return getSupportedProvidersList();
}

/**
 * Auto-migrates any legacy/deprecated model ID on a persisted LLMConfiguration doc.
 * @param {import('mongoose').Document} doc
 */
async function autoMigrateConfigIfNeeded(doc) {
  if (!doc) return doc;
  const normalized = normalizeModelId(doc.providerId, doc.selectedModel);
  if (normalized && normalized !== doc.selectedModel) {
    logger.info(`Auto-migrating deprecated model "${doc.selectedModel}" -> "${normalized}" for provider "${doc.providerId}"`);
    doc.selectedModel = normalized;
    await LLMConfiguration.updateOne({ _id: doc._id }, { selectedModel: normalized });
  }
  return doc;
}

/**
 * Retrieves all configured LLM providers for the authenticated student.
 * Never returns plaintext or ciphertext keys.
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @returns {Promise<Array<object>>}
 */
export async function getUserConfigurations(userId) {
  const configs = await LLMConfiguration.find({ userId }).sort({ updatedAt: -1 });

  await Promise.all(configs.map((c) => autoMigrateConfigIfNeeded(c)));

  // If user has configs but none is marked active, activate the most recent one
  const hasActive = configs.some((c) => c.isActive);
  if (configs.length > 0 && !hasActive) {
    configs[0].isActive = true;
    await LLMConfiguration.updateOne({ _id: configs[0]._id }, { isActive: true });
  }

  return configs.map((c) => c.toSafeJSON());
}

/**
 * Retrieves the currently active LLM configuration for the student.
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @returns {Promise<object|null>}
 */
export async function getActiveUserConfiguration(userId) {
  let config = await LLMConfiguration.findOne({ userId, isActive: true });
  if (!config) {
    // Fall back to most recently updated configuration if any exists
    config = await LLMConfiguration.findOne({ userId }).sort({ updatedAt: -1 });
    if (config) {
      config.isActive = true;
      await config.save();
    }
  }
  await autoMigrateConfigIfNeeded(config);
  return config ? config.toSafeJSON() : null;
}

/**
 * Saves or updates a provider configuration for the authenticated student.
 * Encrypts the API key with AES-256-GCM before saving to database.
 * If apiKey is omitted and the provider was previously configured, preserves the existing encrypted key.
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @param {{ providerId: string, selectedModel: string, apiKey?: string, setActive?: boolean }} param1
 * @returns {Promise<object>} Safe configuration object
 */
export async function saveUserConfiguration(userId, { providerId, selectedModel, apiKey, setActive = true }) {
  if (!isValidProvider(providerId)) {
    throw AppError.badRequest(`Unsupported LLM provider: "${providerId}".`);
  }

  const normalizedModel = normalizeModelId(providerId, selectedModel);

  if (!isValidModelForProvider(providerId, normalizedModel)) {
    throw AppError.badRequest(`Model "${selectedModel}" is not supported for provider "${providerId}".`);
  }

  const existingDoc = await LLMConfiguration.findOne({ userId, providerId });

  if ((!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 8) && !existingDoc) {
    throw AppError.badRequest('API key must be a valid non-empty credential string.');
  }

  // If setting this configuration as active, deactivate other configurations
  if (setActive) {
    await LLMConfiguration.updateMany({ userId }, { isActive: false });
  }

  const updateFields = {
    selectedModel: normalizedModel,
    isActive: setActive,
  };

  if (apiKey && typeof apiKey === 'string' && apiKey.trim().length >= 8) {
    const cleanKey = apiKey.trim();
    // Encrypt API key using AES-256-GCM
    const { encryptedApiKey, iv, authTag, algorithm } = encryptApiKey(cleanKey);
    const keyHint = maskApiKey(cleanKey);

    updateFields.encryptedApiKey = encryptedApiKey;
    updateFields.encryptionMetadata = { iv, authTag, algorithm };
    updateFields.keyHint = keyHint;
    updateFields.connectionStatus = 'configured';
    updateFields.lastTestedAt = null;
    updateFields.lastError = null;
  }

  // Update existing provider config or create a new one
  const updatedDoc = await LLMConfiguration.findOneAndUpdate(
    { userId, providerId },
    updateFields,
    { new: true, upsert: true, runValidators: true }
  );

  logger.info(`Student configured LLM provider: ${providerId} (${selectedModel})`, {
    userId: userId.toString(),
    providerId,
    selectedModel,
    keyUpdated: !!apiKey,
  });

  return updatedDoc.toSafeJSON();
}

/**
 * Deletes a student's provider configuration.
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @param {string} providerId
 * @returns {Promise<{ deleted: boolean, providerId: string }>}
 */
export async function deleteUserConfiguration(userId, providerId) {
  if (!isValidProvider(providerId)) {
    throw AppError.badRequest(`Unsupported LLM provider: "${providerId}".`);
  }

  const deletedDoc = await LLMConfiguration.findOneAndDelete({ userId, providerId });
  if (!deletedDoc) {
    throw AppError.notFound(`No configuration found for provider "${providerId}".`);
  }

  // If the deleted configuration was active, activate another if available
  if (deletedDoc.isActive) {
    const nextConfig = await LLMConfiguration.findOne({ userId }).sort({ updatedAt: -1 });
    if (nextConfig) {
      nextConfig.isActive = true;
      await nextConfig.save();
    }
  }

  logger.info(`Student deleted LLM configuration: ${providerId}`, {
    userId: userId.toString(),
    providerId,
  });

  return { deleted: true, providerId };
}

/**
 * Sets a specific provider configuration as active for the student.
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @param {string} providerId
 * @returns {Promise<object>} Active safe configuration
 */
export async function setActiveUserConfiguration(userId, providerId) {
  if (!isValidProvider(providerId)) {
    throw AppError.badRequest(`Unsupported LLM provider: "${providerId}".`);
  }

  const targetDoc = await LLMConfiguration.findOne({ userId, providerId });
  if (!targetDoc) {
    throw AppError.notFound(`Cannot set active: provider "${providerId}" has not been configured yet.`);
  }

  await LLMConfiguration.updateMany({ userId }, { isActive: false });
  targetDoc.isActive = true;
  await targetDoc.save();

  return targetDoc.toSafeJSON();
}

/**
 * Tests connection to an LLM provider.
 * Can test with an explicitly supplied API key, or using the student's saved encrypted key.
 * Updates the document connection status and lastTestedAt.
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @param {{ providerId: string, selectedModel?: string, apiKey?: string }} param1
 * @returns {Promise<{ success: boolean, message: string, latencyMs: number, provider: string, model: string }>}
 */
export async function testConnection(userId, { providerId, selectedModel = null, apiKey = null }) {
  if (!isValidProvider(providerId)) {
    throw AppError.badRequest(`Unsupported LLM provider: "${providerId}".`);
  }

  const adapter = getProviderAdapter(providerId);
  let keyToTest = apiKey ? apiKey.trim() : null;
  let modelToTest = selectedModel;
  let savedDoc = null;

  // If key is not provided in request body, resolve from student's saved encrypted credentials
  if (!keyToTest) {
    savedDoc = await LLMConfiguration.findOne({ userId, providerId });
    if (!savedDoc) {
      throw AppError.badRequest(
        `No saved API key found for provider "${providerId}". Please provide an API key to test.`
      );
    }

    keyToTest = decryptApiKey(
      savedDoc.encryptedApiKey,
      savedDoc.encryptionMetadata.iv,
      savedDoc.encryptionMetadata.authTag
    );
    if (!modelToTest) {
      modelToTest = savedDoc.selectedModel;
    }
  }

  if (!modelToTest) {
    modelToTest = SUPPORTED_PROVIDERS[providerId].defaultModel;
  }

  try {
    const result = await adapter.testConnection(keyToTest, modelToTest);

    // If testing against a saved configuration, update database status
    if (savedDoc) {
      savedDoc.connectionStatus = 'verified';
      savedDoc.lastTestedAt = new Date();
      savedDoc.lastError = null;
      await savedDoc.save();
    } else {
      // Check if there is an existing document to update status
      const existing = await LLMConfiguration.findOne({ userId, providerId });
      if (existing) {
        existing.connectionStatus = 'verified';
        existing.lastTestedAt = new Date();
        existing.lastError = null;
        await existing.save();
      }
    }

    return result;
  } catch (err) {
    const errorMessage = err.message || 'Connection test failed';

    // Update document status to failed
    const docToUpdate = savedDoc || (await LLMConfiguration.findOne({ userId, providerId }));
    if (docToUpdate) {
      docToUpdate.connectionStatus = 'failed';
      docToUpdate.lastTestedAt = new Date();
      docToUpdate.lastError = errorMessage;
      await docToUpdate.save();
    }

    throw err;
  }
}

/**
 * Resolves the authenticated student's decrypted API key and model for AI execution.
 * MANDATORY REQUIREMENT (prompts/SECURITY.md §3):
 * 1. Resolves exclusively from trusted server-side authentication context.
 * 2. Never accepts user ID from request body.
 * 3. Never falls back to a shared developer key.
 * 4. Throws CONFIGURATION_REQUIRED if no key is configured.
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @param {string|null} preferredProviderId
 * @returns {Promise<{ providerId: string, selectedModel: string, apiKey: string }>}
 */
export async function resolveUserDecryptedKey(userId, preferredProviderId = null) {
  let configDoc;

  if (preferredProviderId) {
    configDoc = await LLMConfiguration.findOne({ userId, providerId: preferredProviderId });
  }

  if (!configDoc) {
    configDoc = await LLMConfiguration.findOne({ userId, isActive: true });
  }

  if (!configDoc) {
    configDoc = await LLMConfiguration.findOne({ userId }).sort({ updatedAt: -1 });
  }

  if (!configDoc) {
    const error = AppError.badRequest(
      'CONFIGURATION_REQUIRED: No LLM provider configured. Please configure an API key in Settings to use UniPilot AI.'
    );
    error.code = 'CONFIGURATION_REQUIRED';
    throw error;
  }

  await autoMigrateConfigIfNeeded(configDoc);

  const apiKey = decryptApiKey(
    configDoc.encryptedApiKey,
    configDoc.encryptionMetadata.iv,
    configDoc.encryptionMetadata.authTag
  );

  return {
    providerId: configDoc.providerId,
    selectedModel: normalizeModelId(configDoc.providerId, configDoc.selectedModel),
    apiKey,
  };
}

/**
 * Fetches live available models from a provider's `/models` endpoint (filtering for
 * active free-tier chat models), with safe fallback to curated static models.
 * @param {string|import('mongoose').Types.ObjectId} userId
 * @param {string} providerId
 * @returns {Promise<{ providerId: string, models: Array<object>, live: boolean, message: string }>}
 */
export async function fetchLiveProviderModels(userId, providerId) {
  if (!isValidProvider(providerId)) {
    throw AppError.badRequest(`Unsupported LLM provider: "${providerId}".`);
  }

  const fallbackModels = SUPPORTED_PROVIDERS[providerId].models;

  try {
    const savedDoc = userId ? await LLMConfiguration.findOne({ userId, providerId }) : null;
    const apiKey = savedDoc
      ? decryptApiKey(
          savedDoc.encryptedApiKey,
          savedDoc.encryptionMetadata.iv,
          savedDoc.encryptionMetadata.authTag
        )
      : null;

    if (providerId === 'gemini') {
      if (!apiKey) {
        return {
          providerId,
          models: fallbackModels,
          live: false,
          message: 'Showing curated Nov 2026 free-tier Gemini models. Save an API key to fetch live models.',
        };
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(10000) }
      );
      if (!res.ok) throw new Error(`Gemini /models returned ${res.status}`);
      const data = await res.json();

      const liveModels = (data.models || [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => {
          const cleanId = (m.name || '').replace(/^models\//i, '');
          return {
            id: cleanId,
            name: m.displayName || cleanId,
            description: m.description || 'Live Google Gemini model',
            contextWindow: m.inputTokenLimit ? `${Math.round(m.inputTokenLimit / 1000)}k tokens` : '1M tokens',
          };
        })
        .filter((m) => !/^gemini-(1\.0|1\.5|2\.0|2\.5)/i.test(m.id));

      if (liveModels.length === 0) {
        return { providerId, models: fallbackModels, live: false, message: 'No active live models returned; using curated defaults.' };
      }

      // Prioritize curated Nov 2026 free-tier models first, then remaining live models
      const curatedIds = new Set(fallbackModels.map((m) => m.id));
      const merged = [
        ...fallbackModels.filter((m) => liveModels.some((lm) => lm.id === m.id) || m.id === 'gemini-3.8-flash'),
        ...liveModels.filter((lm) => !curatedIds.has(lm.id)),
      ];

      return {
        providerId,
        models: merged,
        live: true,
        message: `Fetched ${merged.length} live Gemini models.`,
      };
    }

    if (providerId === 'groq') {
      if (!apiKey) {
        return {
          providerId,
          models: fallbackModels,
          live: false,
          message: 'Showing curated Groq free-tier models. Save an API key to fetch live models.',
        };
      }

      const res = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: `Bearer ${apiKey.trim()}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error(`Groq /models returned ${res.status}`);
      const data = await res.json();

      const liveModels = (data.data || [])
        .filter((m) => m.id && !/(whisper|tts|playai|guard)/i.test(m.id))
        .map((m) => ({
          id: m.id,
          name: m.id,
          description: `Groq live chat model (${m.owned_by || 'Groq'})`,
          contextWindow: m.context_window ? `${Math.round(m.context_window / 1000)}k tokens` : '128k tokens',
        }));

      if (liveModels.length === 0) {
        return { providerId, models: fallbackModels, live: false, message: 'No live chat models returned; using curated defaults.' };
      }

      return {
        providerId,
        models: liveModels,
        live: true,
        message: `Fetched ${liveModels.length} live Groq chat models.`,
      };
    }

    if (providerId === 'openrouter') {
      const headers = apiKey ? { Authorization: `Bearer ${apiKey.trim()}` } : {};
      const res = await fetch('https://openrouter.ai/api/v1/models', {
        headers,
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error(`OpenRouter /models returned ${res.status}`);
      const data = await res.json();

      const freeModels = (data.data || [])
        .filter((m) => {
          const isZeroPricing =
            String(m.pricing?.prompt) === '0' && String(m.pricing?.completion) === '0';
          return isZeroPricing || (m.id && m.id.endsWith(':free'));
        })
        .map((m) => ({
          id: m.id,
          name: m.name || m.id,
          description: m.description ? m.description.slice(0, 120) : '$0 Free-tier OpenRouter model',
          contextWindow: m.context_length ? `${Math.round(m.context_length / 1000)}k tokens` : '128k tokens',
        }));

      if (freeModels.length === 0) {
        return { providerId, models: fallbackModels, live: false, message: 'No $0 free models returned; using curated defaults.' };
      }

      const curatedIds = new Set(fallbackModels.map((m) => m.id));
      const merged = [
        ...fallbackModels,
        ...freeModels.filter((fm) => !curatedIds.has(fm.id)).slice(0, 35),
      ];

      return {
        providerId,
        models: merged,
        live: true,
        message: `Fetched ${merged.length} $0 free-tier OpenRouter models.`,
      };
    }

    return {
      providerId,
      models: fallbackModels,
      live: false,
      message: `Showing curated models for ${SUPPORTED_PROVIDERS[providerId].name}.`,
    };
  } catch (err) {
    logger.warn(`Live model fetch fallback for ${providerId}: ${err.message}`);
    return {
      providerId,
      models: fallbackModels,
      live: false,
      message: `Using curated free-tier models (live fetch unavailable: ${err.message}).`,
    };
  }
}

export default {
  listSupportedProviders,
  getUserConfigurations,
  getActiveUserConfiguration,
  saveUserConfiguration,
  deleteUserConfiguration,
  setActiveUserConfiguration,
  testConnection,
  resolveUserDecryptedKey,
  fetchLiveProviderModels,
};

