import apiClient from './api.js';

/**
 * Image Generation, Job Management & Preference Memory Service
 */

export async function createImageJob(payload) {
  const res = await apiClient.post('/image-jobs', payload);
  return res.data || res;
}

export async function getImageJob(jobId) {
  const res = await apiClient.get(`/image-jobs/${jobId}`);
  return res.data || res;
}

export async function listImageJobs(params = {}) {
  const res = await apiClient.get('/image-jobs', { params });
  return res.data || res;
}

export async function cancelImageJob(jobId) {
  const res = await apiClient.post(`/image-jobs/${jobId}/cancel`);
  return res.data || res;
}

export function getImageUrl(jobId, index = 0) {
  return `/api/v1/image-jobs/${jobId}/image/${index}`;
}

export async function getImageInstructions() {
  const res = await apiClient.get('/images/instructions');
  return res.data || { imageInstructions: '', imagePreferencesHistory: [] };
}

export async function updateImageInstructions(imageInstructions) {
  const res = await apiClient.put('/images/instructions', { imageInstructions });
  return res.data || { imageInstructions: '', imagePreferencesHistory: [] };
}

export async function submitImageFeedback(payload) {
  const res = await apiClient.post('/images/feedback', payload);
  return res.data || res;
}

export default {
  createImageJob,
  getImageJob,
  listImageJobs,
  cancelImageJob,
  getImageUrl,
  getImageInstructions,
  updateImageInstructions,
  submitImageFeedback,
};
