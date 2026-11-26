import AppError from '../utils/AppError.js';
import { isValidProvider, isValidModelForProvider, normalizeModelId } from '../constants/llmProviders.js';

/**
 * Validates request payload for saving or updating an LLM configuration.
 */
export function validateSaveConfig(req, res, next) {
  const { providerId, selectedModel, apiKey } = req.body || {};

  if (!providerId || typeof providerId !== 'string') {
    return next(AppError.validation('Provider ID is required and must be a string.', 'providerId'));
  }

  if (!isValidProvider(providerId.trim())) {
    return next(
      AppError.validation(
        `Invalid provider "${providerId}". Supported providers are: gemini, groq, openrouter, openai, anthropic.`,
        'providerId'
      )
    );
  }

  if (!selectedModel || typeof selectedModel !== 'string' || !selectedModel.trim()) {
    return next(AppError.validation('Selected model is required.', 'selectedModel'));
  }

  if (!isValidModelForProvider(providerId.trim(), selectedModel.trim())) {
    return next(
      AppError.validation(
        `Model "${selectedModel}" is not supported for provider "${providerId}".`,
        'selectedModel'
      )
    );
  }

  if (apiKey !== undefined && apiKey !== null && apiKey !== '') {
    if (typeof apiKey !== 'string' || apiKey.trim().length < 8) {
      return next(
        AppError.validation('Supplied API key must be at least 8 characters long.', 'apiKey')
      );
    }
    req.body.apiKey = apiKey.trim();
  } else {
    req.body.apiKey = null;
  }

  req.body.providerId = providerId.trim();
  req.body.selectedModel = normalizeModelId(req.body.providerId, selectedModel.trim());

  next();
}

/**
 * Validates request payload for testing an LLM connection.
 */
export function validateTestConnection(req, res, next) {
  const { providerId, selectedModel, apiKey } = req.body || {};

  if (!providerId || typeof providerId !== 'string') {
    return next(AppError.validation('Provider ID is required.', 'providerId'));
  }

  if (!isValidProvider(providerId.trim())) {
    return next(
      AppError.validation(
        `Invalid provider "${providerId}". Supported providers are: gemini, groq, openrouter, openai, anthropic.`,
        'providerId'
      )
    );
  }

  if (selectedModel && !isValidModelForProvider(providerId.trim(), selectedModel.trim())) {
    return next(
      AppError.validation(
        `Model "${selectedModel}" is not valid for provider "${providerId}".`,
        'selectedModel'
      )
    );
  }

  if (apiKey !== undefined && apiKey !== null) {
    if (typeof apiKey !== 'string' || apiKey.trim().length < 8) {
      return next(
        AppError.validation('Supplied API key must be at least 8 characters long.', 'apiKey')
      );
    }
  }

  next();
}

export default {
  validateSaveConfig,
  validateTestConnection,
};

