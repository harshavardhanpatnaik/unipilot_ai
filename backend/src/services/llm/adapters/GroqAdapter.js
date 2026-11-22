import BaseAdapter from './BaseAdapter.js';
import AppError from '../../../utils/AppError.js';
import { SUPPORTED_PROVIDERS } from '../../../constants/llmProviders.js';

export class GroqAdapter extends BaseAdapter {
  constructor() {
    super(SUPPORTED_PROVIDERS.groq);
  }

  async testConnection(apiKey, modelId = null) {
    const targetModel = modelId || this.defaultModel;
    const startTime = Date.now();

    try {
      const response = await fetch('https://api.groq.com/openai/v1/models', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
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
        message: 'Groq Cloud API connection verified successfully.',
        latencyMs,
        provider: this.providerId,
        model: targetModel,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (err.name === 'TimeoutError' || err.code === 'UND_ERR_CONNECT_TIMEOUT') {
        throw AppError.badRequest('Connection to Groq Cloud timed out after 12 seconds.');
      }
      throw AppError.badRequest(`Groq connection test failed: ${err.message}`);
    }
  }
}

export default GroqAdapter;

