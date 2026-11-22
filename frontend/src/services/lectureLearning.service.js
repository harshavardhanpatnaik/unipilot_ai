import apiClient from './api.js';

/**
 * Lecture-to-Learning Service for Frontend
 *
 * Implements session creation, multi-format media uploads,
 * 15-node workflow processing, deliverables retrieval, and practice quiz runners.
 */
export async function createSession(payload) {
  const response = await apiClient.post('/learning-sessions', payload);
  return response.data;
}

export async function getSessions() {
  const response = await apiClient.get('/learning-sessions');
  return response.data || [];
}

export async function getSession(id) {
  const response = await apiClient.get(`/learning-sessions/${id}`);
  return response.data;
}

export async function deleteSession(id) {
  const response = await apiClient.delete(`/learning-sessions/${id}`);
  return response.data;
}

export async function uploadSessionMaterialFile(sessionId, file, fileType = '') {
  // Backward compatibility: single file upload
  const formData = new FormData();
  formData.append('files', file);
  if (fileType) formData.append('fileType', fileType);

  const response = await apiClient.post(`/learning-sessions/${sessionId}/materials`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function uploadSessionMaterialFiles(sessionId, files, fileType = '') {
  // Multiple files upload
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  if (fileType) formData.append('fileType', fileType);

  const response = await apiClient.post(`/learning-sessions/${sessionId}/materials`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function uploadSessionMaterialText(sessionId, payload) {
  const response = await apiClient.post(`/learning-sessions/${sessionId}/materials`, payload);
  return response.data;
}

export async function deleteSessionMaterial(sessionId, materialId) {
  const response = await apiClient.delete(`/learning-sessions/${sessionId}/materials/${materialId}`);
  return response.data;
}

export async function processSession(sessionId, options = { async: true }) {
  if (options?.async) {
    const response = await apiClient.post(
      `/learning-sessions/${sessionId}/process?async=true`,
      {},
      { timeout: 30000 }
    );
    return response.data;
  }
  const response = await apiClient.post(
    `/learning-sessions/${sessionId}/process`,
    {},
    { timeout: 180000 }
  );
  return response.data;
}

export async function getSessionStatus(sessionId) {
  const response = await apiClient.get(`/learning-sessions/${sessionId}/status`);
  return response.data;
}

export async function getSessionDeliverables(sessionId) {
  const response = await apiClient.get(`/learning-sessions/${sessionId}/deliverables`);
  return response.data;
}

export async function generateMoreFlashcards(sessionId, payload = {}) {
  const response = await apiClient.post(`/learning-sessions/${sessionId}/flashcards/generate`, payload, {
    timeout: 60000,
  });
  return response.data;
}

export async function generateVivaQuestions(sessionId, payload = {}) {
  const response = await apiClient.post(`/learning-sessions/${sessionId}/viva/generate`, payload, {
    timeout: 60000,
  });
  return response.data;
}

export async function evaluateVivaAnswer(sessionId, payload = {}) {
  const response = await apiClient.post(`/learning-sessions/${sessionId}/viva/evaluate`, payload, {
    timeout: 60000,
  });
  return response.data;
}

export async function startSessionQuiz(sessionId, payload = {}) {
  const response = await apiClient.post(`/learning-sessions/${sessionId}/quiz/start`, payload, {
    timeout: 60000,
  });
  return response.data;
}

export async function submitSessionQuiz(sessionId, payload) {
  const response = await apiClient.post(`/learning-sessions/${sessionId}/quiz/submit`, payload);
  return response.data;
}

export default {
  createSession,
  getSessions,
  getSession,
  deleteSession,
  uploadSessionMaterialFile,
  uploadSessionMaterialText,
  deleteSessionMaterial,
  processSession,
  getSessionStatus,
  getSessionDeliverables,
  generateMoreFlashcards,
  generateVivaQuestions,
  evaluateVivaAnswer,
  startSessionQuiz,
  submitSessionQuiz,
};

