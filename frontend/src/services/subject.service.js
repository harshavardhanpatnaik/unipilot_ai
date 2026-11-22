import apiClient from './api.js';

/**
 * Subject Service for Frontend
 *
 * Implements CRUD and data access for student academic subjects.
 */
export async function getSubjects() {
  const response = await apiClient.get('/subjects');
  return response.data || [];
}

export async function getSubject(id) {
  const response = await apiClient.get(`/subjects/${id}`);
  return response.data;
}

export async function createSubject(payload) {
  const response = await apiClient.post('/subjects', payload);
  return response.data;
}

export async function updateSubject(id, payload) {
  const response = await apiClient.patch(`/subjects/${id}`, payload);
  return response.data;
}

export async function deleteSubject(id) {
  const response = await apiClient.delete(`/subjects/${id}`);
  return response.data;
}

export default {
  getSubjects,
  getSubject,
  createSubject,
  updateSubject,
  deleteSubject,
};

