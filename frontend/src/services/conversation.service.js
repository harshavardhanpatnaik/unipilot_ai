import apiClient from './api.js';

/**
 * User Interaction & Academic Assistant Service for Frontend
 *
 * Implements conversations, message history, academic context binding,
 * citation retrieval, feedback, and image generation jobs.
 */

export async function createConversation(payload = {}) {
  const response = await apiClient.post('/conversations', payload);
  return response.data;
}

export async function getUserConversations() {
  const response = await apiClient.get('/conversations');
  return response.data || [];
}

export async function getConversation(id) {
  const response = await apiClient.get(`/conversations/${id}`);
  return response.data;
}

export async function renameConversation(id, title) {
  const response = await apiClient.patch(`/conversations/${id}/rename`, { title });
  return response.data;
}

export async function deleteConversation(id) {
  const response = await apiClient.delete(`/conversations/${id}`);
  return response.data;
}

export async function clearConversation(id) {
  const response = await apiClient.delete(`/conversations/${id}/messages`);
  return response.data;
}

export async function sendMessage(id, message) {
  const response = await apiClient.post(
    `/conversations/${id}/messages`,
    { message },
    { timeout: 90000 } // Allow up to 90s for LLM inference + grounding
  );
  return response.data;
}

export async function updateMessageFeedback(conversationId, messageId, feedback) {
  const response = await apiClient.patch(
    `/conversations/${conversationId}/messages/${messageId}/feedback`,
    { feedback }
  );
  return response.data;
}

// Image generation jobs (Playwright / Google Flow / DALL-E)
export async function createImageJob(payload) {
  const response = await apiClient.post('/image-jobs', payload);
  return response.data;
}

export async function getImageJob(id) {
  const response = await apiClient.get(`/image-jobs/${id}`);
  return response.data;
}

export async function approveImageJob(id, payload = {}) {
  const response = await apiClient.post(`/image-jobs/${id}/approve`, payload, {
    timeout: 60000,
  });
  return response.data;
}

export async function cancelImageJob(id) {
  const response = await apiClient.post(`/image-jobs/${id}/cancel`);
  return response.data;
}

export default {
  createConversation,
  getUserConversations,
  getConversation,
  renameConversation,
  deleteConversation,
  clearConversation,
  sendMessage,
  updateMessageFeedback,
  createImageJob,
  getImageJob,
  approveImageJob,
  cancelImageJob,
};

