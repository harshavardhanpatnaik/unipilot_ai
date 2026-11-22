import apiClient from './api.js';

/**
 * Image Generation & Job Management Service
 *
 * Implements Phase 4 Frontend Integration:
 * - Creates, lists, polls, and cancels Google Flow image generation jobs.
 * - Safely handles image binary URLs with authenticated session tokens.
 */

/**
 * Creates a new image generation job.
 * @param {object} payload - { prompt, model, aspectRatio, imageCount }
 * @returns {Promise<object>} Created job
 */
export async function createImageJob(payload) {
  const res = await apiClient.post('/image-jobs', payload);
  return res.data || res;
}

/**
 * Retrieves the status and progress logs of an image job.
 * @param {string} jobId
 * @returns {Promise<object>}
 */
export async function getImageJob(jobId) {
  const res = await apiClient.get(`/image-jobs/${jobId}`);
  return res.data || res;
}

/**
 * Lists the student's recent image generation jobs.
 * @param {object} [params={}] - { limit, skip }
 * @returns {Promise<Array<object>>}
 */
export async function listImageJobs(params = {}) {
  const res = await apiClient.get('/image-jobs', { params });
  return res.data || res;
}

/**
 * Cancels a running or pending image generation job.
 * @param {string} jobId
 * @returns {Promise<object>}
 */
export async function cancelImageJob(jobId) {
  const res = await apiClient.post(`/image-jobs/${jobId}/cancel`);
  return res.data || res;
}

/**
 * Constructs the authenticated stream URL for a generated image.
 * @param {string} jobId
 * @param {number} [index=0]
 * @returns {string} Relative URL to authenticated image endpoint
 */
export function getImageUrl(jobId, index = 0) {
  return `/api/v1/image-jobs/${jobId}/image/${index}`;
}

export default {
  createImageJob,
  getImageJob,
  listImageJobs,
  cancelImageJob,
  getImageUrl,
};
