import apiClient from './api';

/**
 * Frontend Authentication API Service.
 * Follows the secure HTTP-only cookie strategy.
 * No tokens are stored in browser JavaScript or Web Storage.
 */
export async function registerStudent({ name, email, password }) {
  const response = await apiClient.post('/auth/register', { name, email, password });
  return response.data;
}

export async function loginStudent({ email, password }) {
  const response = await apiClient.post('/auth/login', { email, password });
  return response.data;
}

export async function logoutStudent() {
  await apiClient.post('/auth/logout');
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data?.user;
}

export default {
  registerStudent,
  loginStudent,
  logoutStudent,
  fetchCurrentUser,
};
