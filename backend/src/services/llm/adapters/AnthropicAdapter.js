import BaseAdapter from './BaseAdapter.js';
import AppError from '../../../utils/AppError.js';
import { SUPPORTED_PROVIDERS } from '../../../constants/llmProviders.js';

export class AnthropicAdapter extends BaseAdapter {
  constructor() {
    super(SUPPORTED_PROVIDERS.anthropic);
  }

  async testConnection(apiKey, modelId = null) {
    const targetModel = modelId || this.defaultModel;
    const startTime = Date.now();

    try {
      const response = await fetch('https://api.anthropic.com/v1/models', {
        method: 'GET',
        headers: {
          'x-api-key': apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        let errJson = null;
        try {
          errJson = await response.json();
        } catch {}
        this.normalizeHttpError(response, errJson);
      }

      return {
        success: true,
        message: 'Anthropic API connection verified successfully.',
        latencyMs,
        provider: this.providerId,
        model: targetModel,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (err.name === 'TimeoutError' || err.code === 'UND_ERR_CONNECT_TIMEOUT') {
        throw AppError.badRequest('Connection to Anthropic timed out after 12 seconds.');
      }
      throw AppError.badRequest(`Anthropic connection test failed: ${err.message}`);
    }
  }
}

export default AnthropicAdapter;

