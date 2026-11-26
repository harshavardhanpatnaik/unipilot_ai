import { sendSuccess } from '../utils/response.js';
import * as llmService from '../services/llm.service.js';
import { SUPPORTED_PROVIDERS, isValidProvider } from '../constants/llmProviders.js';
import AppError from '../utils/AppError.js';

/**
 * GET /api/v1/llm/providers
 * Returns all supported LLM providers and their available models.
 */
export async function getProviders(req, res, next) {
  try {
    const providers = llmService.listSupportedProviders();
    return sendSuccess(res, {
      statusCode: 200,
      data: { providers },
      message: 'Supported LLM providers retrieved successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/llm/providers/:providerId/models
 * Returns available models for a specific provider.
 */
export async function getProviderModels(req, res, next) {
  try {
    const { providerId } = req.params;
    if (!isValidProvider(providerId)) {
      throw AppError.badRequest(`Unsupported LLM provider: "${providerId}".`);
    }

    const provider = SUPPORTED_PROVIDERS[providerId];
    return sendSuccess(res, {
      statusCode: 200,
      data: {
        providerId,
        providerName: provider.name,
        defaultModel: provider.defaultModel,
        models: provider.models,
      },
      message: `Models for provider "${provider.name}" retrieved successfully.`,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/llm/providers/:providerId/live-models
 * Queries the provider's live /models endpoint using the student's saved key (when required),
 * filtering for active free-tier chat models.
 */
export async function getLiveProviderModels(req, res, next) {
  try {
    const userId = req.user?._id;
    const { providerId } = req.params;
    const result = await llmService.fetchLiveProviderModels(userId, providerId);

    return sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/llm/config
 * Retrieves the authenticated student's configured LLM providers and active model.
 * Never returns plaintext or ciphertext API keys.
 */
export async function getUserConfigs(req, res, next) {
  try {
    const userId = req.user._id;
    const configurations = await llmService.getUserConfigurations(userId);
    const activeConfig = await llmService.getActiveUserConfiguration(userId);

    return sendSuccess(res, {
      statusCode: 200,
      data: {
        configurations,
        activeConfig,
        hasConfiguredProvider: configurations.length > 0,
      },
      message: 'Student LLM configurations retrieved successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/llm/config
 * Saves or updates a provider configuration with AES-256-GCM encryption.
 */
export async function saveConfig(req, res, next) {
  try {
    const userId = req.user._id;
    const { providerId, selectedModel, apiKey, setActive } = req.body;

    const savedConfig = await llmService.saveUserConfiguration(userId, {
      providerId,
      selectedModel,
      apiKey,
      setActive: setActive !== false,
    });

    return sendSuccess(res, {
      statusCode: 200,
      data: { configuration: savedConfig },
      message: `LLM configuration for "${providerId}" saved and encrypted successfully.`,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/v1/llm/config/:providerId
 * Deletes a student's provider configuration.
 */
export async function deleteConfig(req, res, next) {
  try {
    const userId = req.user._id;
    const providerId = req.params.providerId || req.body.providerId;

    if (!providerId) {
      throw AppError.badRequest('Provider ID must be specified for deletion.');
    }

    const result = await llmService.deleteUserConfiguration(userId, providerId);

    return sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: `Configuration for provider "${providerId}" has been removed.`,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/llm/config/active
 * Sets a configured provider as active.
 */
export async function setActiveConfig(req, res, next) {
  try {
    const userId = req.user._id;
    const { providerId } = req.body;

    if (!providerId) {
      throw AppError.badRequest('Provider ID is required.');
    }

    const updated = await llmService.setActiveUserConfiguration(userId, providerId);

    return sendSuccess(res, {
      statusCode: 200,
      data: { activeConfig: updated },
      message: `Provider "${providerId}" is now the active LLM provider.`,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/llm/test-connection
 * Tests API key connectivity for a provider.
 */
export async function testConnection(req, res, next) {
  try {
    const userId = req.user._id;
    const { providerId, selectedModel, apiKey } = req.body;

    const result = await llmService.testConnection(userId, {
      providerId,
      selectedModel,
      apiKey,
    });

    return sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: result.message || 'Connection test succeeded.',
    });
  } catch (err) {
    next(err);
  }
}

export default {
  getProviders,
  getProviderModels,
  getLiveProviderModels,
  getUserConfigs,
  saveConfig,
  deleteConfig,
  setActiveConfig,
  testConnection,
};

