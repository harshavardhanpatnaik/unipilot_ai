import AppError from '../../../utils/AppError.js';

/**
 * Base Provider Adapter class.
 * All specific LLM provider adapters inherit from this common interface.
 */
export class BaseAdapter {
  constructor(providerInfo) {
    this.providerId = providerInfo.id;
    this.providerName = providerInfo.name;
    this.defaultModel = providerInfo.defaultModel;
    this.timeoutMs = 12000;
  }

  /**
   * Tests API key validity against the provider's API.
   * @param {string} apiKey - Decrypted API key to validate
   * @param {string} modelId - Model ID to verify
   * @returns {Promise<{ success: boolean, message: string, latencyMs: number, model: string }>}
   */
  async testConnection(apiKey, modelId) {
    throw new Error('testConnection must be implemented by adapter subclass.');
  }

  /**
   * Normalizes provider-specific HTTP errors into safe, standard AppErrors.
   * Ensures keys and internal stack traces are NEVER leaked in error messages.
   * @param {Response} response - Fetch response object
   * @param {any} errorBody - Parsed response body or text
   */
  normalizeHttpError(response, errorBody = null) {
    const status = response.status;
    let detailMessage = '';

    if (errorBody && typeof errorBody === 'object') {
      detailMessage = errorBody.error?.message || errorBody.message || '';
    } else if (typeof errorBody === 'string') {
      detailMessage = errorBody.slice(0, 150);
    }

    if (status === 401 || status === 403) {
      throw AppError.unauthorized(
        `The ${this.providerName} API key was rejected as invalid or unauthorized. Please verify the key in your provider dashboard.`
      );
    }

    if (status === 429) {
      throw AppError.badRequest(
        `${this.providerName} rate limit or quota exceeded. Please check your account credits and usage limits.`
      );
    }

    if (status === 404) {
      throw AppError.notFound(
        `The selected model or endpoint was not found on ${this.providerName}.`
      );
    }

    throw AppError.badRequest(
      `${this.providerName} returned error (${status})${detailMessage ? `: ${detailMessage}` : '.'}`
    );
  }
}

export default BaseAdapter;

