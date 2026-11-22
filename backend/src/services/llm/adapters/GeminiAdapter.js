import BaseAdapter from './BaseAdapter.js';
import AppError from '../../../utils/AppError.js';
import { SUPPORTED_PROVIDERS } from '../../../constants/llmProviders.js';

export class GeminiAdapter extends BaseAdapter {
  constructor() {
    super(SUPPORTED_PROVIDERS.gemini);
  }

  async testConnection(apiKey, modelId = null) {
    const targetModel = modelId || this.defaultModel;
    const startTime = Date.now();

    try {
      // Query Google Generative Language API models endpoint with key parameter
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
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
        message: 'Google Gemini API connection verified successfully.',
        latencyMs,
        provider: this.providerId,
        model: targetModel,
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      if (err.name === 'TimeoutError' || err.code === 'UND_ERR_CONNECT_TIMEOUT') {
        throw AppError.badRequest('Connection to Google Gemini API timed out after 12 seconds.');
      }
      throw AppError.badRequest(`Google Gemini connection test failed: ${err.message}`);
    }
  }
}

export default GeminiAdapter;

