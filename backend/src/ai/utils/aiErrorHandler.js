import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';

/**
 * AI Error Normalizer and Guard
 * Protects secrets and categorizes AI execution failures into student-friendly messages.
 */
export function normalizeAIError(error, context = {}) {
  // If already an AppError, preserve code and message
  if (error instanceof AppError) {
    return error;
  }

  const rawMessage = error?.message || '';
  const errorName = error?.name || '';
  const errorCode = error?.code || '';
  const errorStatus = error?.status || error?.statusCode || 500;

  // 1. Missing BYOK Configuration
  if (errorCode === 'CONFIGURATION_REQUIRED' || rawMessage.includes('CONFIGURATION_REQUIRED')) {
    const err = AppError.badRequest(
      'No AI provider configured. Please configure an API key in Settings to use UniPilot AI.'
    );
    err.code = 'CONFIGURATION_REQUIRED';
    return err;
  }

  // 2. Rate Limit or Quota Exceeded (429)
  if (
    errorStatus === 429 ||
    errorCode === 'RATE_LIMIT_EXCEEDED' ||
    rawMessage.includes('429') ||
    rawMessage.includes('quota') ||
    rawMessage.includes('rate limit') ||
    rawMessage.includes('Too Many Requests')
  ) {
    return new AppError(
      `Rate limit exceeded with ${context.provider || 'AI provider'}. Please wait a moment before trying again.`,
      429,
      'RATE_LIMIT_EXCEEDED'
    );
  }

  // 3. Timeout or Network Disruption (504)
  if (
    errorStatus === 504 ||
    errorName === 'TimeoutError' ||
    errorCode === 'UND_ERR_CONNECT_TIMEOUT' ||
    rawMessage.includes('timeout') ||
    rawMessage.includes('timed out') ||
    rawMessage.includes('aborted due to timeout')
  ) {
    return new AppError(
      `The ${context.provider || 'AI provider'} request timed out. Please try again or switch to a faster model in Settings.`,
      504,
      'LLM_TIMEOUT'
    );
  }

  // 4. Invalid or Expired API Key (401 / 403)
  if (
    errorStatus === 401 ||
    errorStatus === 403 ||
    rawMessage.includes('401') ||
    rawMessage.includes('403') ||
    rawMessage.includes('Unauthorized') ||
    rawMessage.includes('unauthorized') ||
    (rawMessage.includes('invalid') && rawMessage.includes('API key'))
  ) {
    return new AppError(
      `Authentication failed with ${context.provider || 'AI provider'}. Please verify your API key in Settings.`,
      401,
      'PROVIDER_AUTH_FAILED'
    );
  }

  // 5. Output Parse Failure
  if (rawMessage.includes('OUTPUT_PARSE_FAILURE')) {
    return AppError.badRequest(
      'The AI model failed to produce a valid academic response format. Please retry the request.'
    );
  }

  // Log error safely without personal context
  logger.error('Unexpected AI execution error encountered', {
    name: errorName,
    message: rawMessage,
    workflow: context.workflow || 'unknown',
  });

  return AppError.internal('An error occurred during AI processing. Please try again.');
}

export default {
  normalizeAIError,
};
