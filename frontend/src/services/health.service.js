import apiClient from './api';

/**
 * Health check service for frontend to probe backend API status.
 */
export async function getBackendHealth() {
  return apiClient.get('/health');
}

export default {
  getBackendHealth,
};

