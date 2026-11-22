import apiClient from './api.js';

/**
 * Google Flow Authentication & Session Service
 *
 * Implements Phase 3:
 * Allows student to connect, view status, cancel, or disconnect their
 * Google Flow session securely.
 *
 * SECURITY COMPLIANCE:
 * 1. Plaintext cookies, session tokens, or passwords are NEVER returned or stored in localStorage.
 * 2. Authenticates through secure HTTP-only cookies managed by the browser.
 */

/**
 * Retrieves the student's current Google Flow connection status.
 * @returns {Promise<object>} Safe session status object
 */
export async function getStatus() {
  const res = await apiClient.get('/google-flow/status');
  return res.data || res;
}

/**
 * Initiates the Google Flow manual authentication workflow.
 * Spawns a visible browser window on the student's computer.
 * @returns {Promise<object>} Status object
 */
export async function connect() {
  const res = await apiClient.post('/google-flow/connect');
  return res.data || res;
}

/**
 * Verifies whether authentic Google session cookies exist in the dedicated profile.
 * @returns {Promise<object>} Verification result object { authenticated, message, session }
 */
export async function verify() {
  const res = await apiClient.post('/google-flow/verify');
  return res.data || res;
}

/**
 * Disconnects the student's Google Flow account and revokes stored session state.
 * @returns {Promise<object>} Safe disconnected status confirmation
 */
export async function disconnect() {
  const res = await apiClient.post('/google-flow/disconnect');
  return res.data || res;
}

/**
 * Cancels an in-progress authentication attempt.
 * @returns {Promise<object>}
 */
export async function cancel() {
  const res = await apiClient.post('/google-flow/cancel');
  return res.data || res;
}

export default {
  getStatus,
  connect,
  verify,
  disconnect,
  cancel,
};
