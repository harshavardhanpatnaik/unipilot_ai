import axios from 'axios';

/**
 * Reusable Axios API Client Foundation for UniPilot AI.
 * Uses environment-based backend URL with fallback to local development API.
 *
 * SECURITY COMPLIANCE (prompts/SECURITY.md):
 * Authentication strictly relies on secure, HTTP-only cookies.
 * NO sensitive tokens or credentials are stored in localStorage or sessionStorage.
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Ensures browser transmits secure HTTP-only auth cookies automatically
});

// Response interceptor: normalizes standardized backend error responses
apiClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const normalizedError = {
      message: error.response?.data?.error?.message || error.message || 'An unexpected error occurred.',
      code: error.response?.data?.error?.code || 'NETWORK_ERROR',
      status: error.response?.status || 500,
      requestId: error.response?.data?.error?.requestId || null,
      details: error.response?.data?.error?.details || null,
    };

    return Promise.reject(normalizedError);
  }
);

export default apiClient;
