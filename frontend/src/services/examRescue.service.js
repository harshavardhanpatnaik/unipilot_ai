import apiClient from './api.js';

/**
 * Exam Rescue Service for Frontend
 *
 * Implements LangGraph analysis invocation (with 120s timeout for multi-PDF analysis),
 * study plan retrieval, milestone progress toggles, practice MCQ tests, and evaluation reports.
 */
export async function runAnalysis(payload) {
  const response = await apiClient.post('/exam-rescue/analyze', payload, {
    timeout: 120000,
  });
  return response.data;
}

export async function getStudyPlan(subjectId) {
  const response = await apiClient.get(`/exam-rescue/study-plan/${subjectId}`);
  return response.data;
}

export async function updateTopicProgress(planId, topicId, completed = true) {
  const response = await apiClient.patch(`/exam-rescue/study-plan/${planId}/topic/${topicId}`, {
    completed,
  });
  return response.data;
}

export async function updateScheduleProgress(planId, scheduleId, completed = true) {
  const response = await apiClient.patch(`/exam-rescue/study-plan/${planId}/schedule/${scheduleId}`, {
    completed,
  });
  return response.data;
}

export async function generateQuiz(payload) {
  const response = await apiClient.post('/exam-rescue/quiz/generate', payload, {
    timeout: 120000,
  });
  return response.data;
}

export async function submitQuiz(payload) {
  const response = await apiClient.post('/exam-rescue/quiz/submit', payload, {
    timeout: 60000,
  });
  return response.data;
}

export async function getQuiz(quizId) {
  const response = await apiClient.get(`/exam-rescue/quiz/${quizId}`);
  return response.data;
}

export async function getQuizzesBySubject(subjectId) {
  const response = await apiClient.get(`/exam-rescue/quizzes/${subjectId}`);
  return response.data || [];
}

export default {
  runAnalysis,
  getStudyPlan,
  updateTopicProgress,
  updateScheduleProgress,
  generateQuiz,
  submitQuiz,
  getQuiz,
  getQuizzesBySubject,
};
