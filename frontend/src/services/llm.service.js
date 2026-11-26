import apiClient from './api';

/**
 * Frontend BYOK LLM Service
 * Communicates with backend /api/v1/llm endpoints.
 *
 * SECURITY COMPLIANCE:
 * 1. API keys are transmitted solely over HTTPS in POST payloads.
 * 2. API keys are NEVER saved to localStorage or sessionStorage.
 * 3. The frontend receives only masked hints (e.g. "••••••••cdef") from the backend.
 */

/**
 * Fetches all supported LLM providers and their available models.
 */
export async function getSupportedProviders() {
  const response = await apiClient.get('/llm/providers');
  return response.data?.providers || [];
}

/**
 * Fetches models for a specific provider.
 */
export async function getProviderModels(providerId) {
  const response = await apiClient.get(`/llm/providers/${encodeURIComponent(providerId)}/models`);
  return response.data?.models || [];
}

/**
 * Fetches live available models for a specific provider from its /models endpoint.
 */
export async function getLiveProviderModels(providerId) {
  const response = await apiClient.get(`/llm/providers/${encodeURIComponent(providerId)}/live-models`);
  return response.data || { providerId, models: [], live: false, message: '' };
}

/**
 * Retrieves the authenticated student's configured LLM providers and active model.
 */
export async function getUserConfigs() {
  const response = await apiClient.get('/llm/config');
  return response.data || { configurations: [], activeConfig: null, hasConfiguredProvider: false };
}

/**
 * Saves and encrypts an LLM provider configuration for the authenticated student.
 */
export async function saveUserConfig({ providerId, selectedModel, apiKey, setActive = true }) {
  const response = await apiClient.post('/llm/config', {
    providerId,
    selectedModel,
    apiKey,
    setActive,
  });
  return response.data?.configuration;
}

/**
 * Deletes a student's provider configuration.
 */
export async function deleteUserConfig(providerId) {
  const response = await apiClient.delete(`/llm/config/${encodeURIComponent(providerId)}`);
  return response.data;
}

/**
 * Sets a specific provider configuration as the active one.
 */
export async function setActiveConfig(providerId) {
  const response = await apiClient.post('/llm/config/active', { providerId });
  return response.data?.activeConfig;
}

/**
 * Tests connection to an LLM provider.
 * Can test with a new key or an already saved key.
 */
export async function testConnection({ providerId, selectedModel, apiKey = null }) {
  const payload = { providerId, selectedModel };
  if (apiKey) {
    payload.apiKey = apiKey;
  }
  const response = await apiClient.post('/llm/test-connection', payload);
  return response.data;
}

export default {
  getSupportedProviders,
  getProviderModels,
  getLiveProviderModels,
  getUserConfigs,
  saveUserConfig,
  deleteUserConfig,
  setActiveConfig,
  testConnection,
};

