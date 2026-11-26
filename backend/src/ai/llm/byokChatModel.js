import { AIMessage } from '@langchain/core/messages';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';
import { normalizeModelId } from '../../constants/llmProviders.js';

/**
 * Universal BYOK Chat Model Client
 *
 * Implements a unified interface for LangChain.js / LangGraph.js workflows across
 * all 5 supported BYOK providers: Google Gemini, Groq, OpenRouter, OpenAI, and Anthropic.
 *
 * SECURITY:
 * 1. Operates solely with decrypted keys passed at runtime from trusted server context.
 * 2. Never exposes credentials to client responses or system logs.
 * 3. Enforces request timeouts and transient error retry policies.
 */
export class BYOKChatModel {
  /**
   * @param {object} options
   * @param {string} options.providerId - 'gemini' | 'groq' | 'openrouter' | 'openai' | 'anthropic'
   * @param {string} options.selectedModel - Model identifier
   * @param {string} options.apiKey - Decrypted API key
   * @param {number} [options.temperature=0.3]
   * @param {number} [options.timeoutMs=30000]
   * @param {number} [options.maxRetries=2]
   */
  constructor({
    providerId,
    selectedModel,
    apiKey,
    temperature = 0.3,
    timeoutMs = 30000,
    maxRetries = 2,
  }) {
    if (!providerId || !selectedModel || !apiKey) {
      throw AppError.badRequest('Incomplete parameters for BYOKChatModel initialization.');
    }

    this.providerId = providerId;
    this.selectedModel = normalizeModelId(providerId, selectedModel);
    this.apiKey = apiKey;
    this.temperature = temperature;
    this.timeoutMs = timeoutMs;
    this.maxRetries = maxRetries;
  }

  get provider() {
    return this.providerId;
  }

  get modelName() {
    return this.selectedModel;
  }

  /**
   * Invokes the model with a list of messages.
   * Compatible with LangChain runnable interface.
   * @param {Array<import('@langchain/core/messages').BaseMessage|object>} messages
   * @returns {Promise<AIMessage>}
   */
  async invoke(messages) {
    let lastError = null;
    let delayMs = 1000;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          logger.info(`Retrying ${this.providerId} request (attempt ${attempt + 1}/${this.maxRetries + 1})...`);
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          delayMs *= 2; // Exponential backoff
        }

        const result = await this._executeRequest(messages);
        return result;
      } catch (err) {
        lastError = err;
        // Only retry on transient errors (rate limit 429 or server errors 500, 502, 503, 504, or network timeout)
        const isTransient =
          err.statusCode === 429 ||
          (err.statusCode >= 500 && err.statusCode < 600) ||
          err.name === 'TimeoutError' ||
          err.code === 'UND_ERR_CONNECT_TIMEOUT';

        if (!isTransient || attempt === this.maxRetries) {
          break;
        }
      }
    }

    throw lastError;
  }

  /**
   * Routes the prompt to the appropriate provider API endpoint.
   * @private
   */
  async _executeRequest(messages) {
    switch (this.providerId) {
      case 'gemini':
        return this._callGemini(messages);
      case 'groq':
        return this._callOpenAICompatible('https://api.groq.com/openai/v1/chat/completions', messages);
      case 'openrouter':
        return this._callOpenRouter(messages);
      case 'openai':
        return this._callOpenAICompatible('https://api.openai.com/v1/chat/completions', messages);
      case 'anthropic':
        return this._callAnthropic(messages);
      default:
        throw AppError.badRequest(`Unsupported LLM provider: "${this.providerId}".`);
    }
  }

  /**
   * Normalizes messages to role/content pairs.
   * @private
   */
  _normalizeMessages(messages) {
    return messages.map((msg) => {
      if (typeof msg === 'string') {
        return { role: 'user', content: msg };
      }
      let role = 'user';
      const type = msg._getType ? msg._getType() : msg.role;
      if (type === 'system') role = 'system';
      else if (type === 'ai' || type === 'assistant') role = 'assistant';
      else if (type === 'human' || type === 'user') role = 'user';

      const content = typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content);
      return { role, content };
    });
  }

  /**
   * Call Google Gemini API
   * @private
   */
  _callGemini_mergeSystem(norm) {
    const systemParts = norm.filter((m) => m.role === 'system').map((m) => m.content);
    return systemParts.length > 0 ? systemParts.join('\n\n') : null;
  }

  async _callGemini(messages) {
    const norm = this._normalizeMessages(messages);
    const systemText = this._callGemini_mergeSystem(norm);
    const nonSystem = norm.filter((m) => m.role !== 'system');

    // Convert messages to Gemini contents format
    const contents = nonSystem.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const body = {
      contents,
      generationConfig: {
        temperature: this.temperature,
      },
    };

    if (systemText) {
      body.systemInstruction = {
        parts: [{ text: systemText }],
      };
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.selectedModel)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!response.ok) {
      let errBody = null;
      try {
        errBody = await response.json();
      } catch {}
      this._handleHttpError(response.status, errBody);
    }

    const json = await response.json();
    const candidate = json.candidates?.[0];
    const text = candidate?.content?.parts?.[0]?.text || '';
    const usage = json.usageMetadata
      ? {
          promptTokens: json.usageMetadata.promptTokenCount,
          completionTokens: json.usageMetadata.candidatesTokenCount,
          totalTokens: json.usageMetadata.totalTokenCount,
        }
      : null;

    return new AIMessage({
      content: text,
      response_metadata: {
        provider: 'gemini',
        model: this.selectedModel,
        usage,
      },
    });
  }

  /**
   * Call OpenAI-compatible endpoints (Groq, OpenAI)
   * @private
   */
  async _callOpenAICompatible(url, messages, extraHeaders = {}) {
    const norm = this._normalizeMessages(messages);

    const body = {
      model: this.selectedModel,
      messages: norm,
      temperature: this.temperature,
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey.trim()}`,
        ...extraHeaders,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!response.ok) {
      let errBody = null;
      try {
        errBody = await response.json();
      } catch {}
      this._handleHttpError(response.status, errBody);
    }

    const json = await response.json();
    const text = json.choices?.[0]?.message?.content || '';
    const usage = json.usage
      ? {
          promptTokens: json.usage.prompt_tokens,
          completionTokens: json.usage.completion_tokens,
          totalTokens: json.usage.total_tokens,
        }
      : null;

    return new AIMessage({
      content: text,
      response_metadata: {
        provider: this.providerId,
        model: this.selectedModel,
        usage,
      },
    });
  }

  /**
   * Call OpenRouter API
   * @private
   */
  async _callOpenRouter(messages) {
    return this._callOpenAICompatible('https://openrouter.ai/api/v1/chat/completions', messages, {
      'HTTP-Referer': 'https://unipilot.ai',
      'X-Title': 'UniPilot AI',
    });
  }

  /**
   * Call Anthropic API
   * @private
   */
  async _callAnthropic(messages) {
    const norm = this._normalizeMessages(messages);
    const systemMsg = norm.find((m) => m.role === 'system');
    const chatMessages = norm
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }));

    const body = {
      model: this.selectedModel,
      messages: chatMessages,
      max_tokens: 4096,
      temperature: this.temperature,
    };

    if (systemMsg) {
      body.system = systemMsg.content;
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey.trim(),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!response.ok) {
      let errBody = null;
      try {
        errBody = await response.json();
      } catch {}
      this._handleHttpError(response.status, errBody);
    }

    const json = await response.json();
    const textBlock = json.content?.find((c) => c.type === 'text');
    const text = textBlock ? textBlock.text : '';
    const usage = json.usage
      ? {
          promptTokens: json.usage.input_tokens,
          completionTokens: json.usage.output_tokens,
          totalTokens: (json.usage.input_tokens || 0) + (json.usage.output_tokens || 0),
        }
      : null;

    return new AIMessage({
      content: text,
      response_metadata: {
        provider: 'anthropic',
        model: this.selectedModel,
        usage,
      },
    });
  }

  /**
   * Safe HTTP error handling
   * @private
   */
  _handleHttpError(status, errorBody) {
    let message = '';
    if (errorBody && typeof errorBody === 'object') {
      message = errorBody.error?.message || errorBody.message || '';
    }

    if (status === 401 || status === 403) {
      throw AppError.unauthorized(
        `The ${this.providerId} API key was rejected as invalid or unauthorized. Please verify the key in Settings.`
      );
    }

    if (status === 429) {
      throw AppError.badRequest(
        `${this.providerId} rate limit or quota exceeded. Please check your provider account limits.`
      );
    }

    if (status === 404) {
      throw AppError.notFound(`Model "${this.selectedModel}" was not found on ${this.providerId}.`);
    }

    throw AppError.badRequest(
      `${this.providerId} request failed with status ${status}${message ? `: ${message}` : ''}`
    );
  }
}

export default BYOKChatModel;

