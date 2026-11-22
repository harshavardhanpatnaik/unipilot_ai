import { createExamRescueWorkflow } from '../ai/graph/examRescueWorkflow.js';
import StudyPlan from '../models/studyPlan.model.js';
import Subject from '../models/subject.model.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * Exam Rescue Orchestration Service
 *
 * Implements prompts/REQUIREMENTS.md §4.C & §4.D
 * Executes the 12-node LangGraph workflow and manages study plan tracking.
 */

/**
 * Executes the complete Exam Rescue analysis workflow.
 * @param {string} userId - Authenticated student ID
 * @param {string} subjectId - Subject ID
 * @param {object} [options={}]
 * @param {Date|string} [options.examDate]
 * @param {number} [options.dailyStudyHours]
 * @param {object} [options.llm] - Optional test mock
 * @returns {Promise<object>} Complete analysis and persisted study plan
 */
export async function runExamRescueAnalysis(userId, subjectId, options = {}) {
  if (!userId || !subjectId) {
    throw AppError.badRequest('User ID and Subject ID are required to run Exam Rescue analysis.');
  }

  const subject = await Subject.findOne({ _id: subjectId, userId });
  if (!subject) {
    throw AppError.notFound('Subject not found or access denied.');
  }

  // Update subject examDate and dailyStudyHours if passed
  if (options.examDate) {
    const parsedDate = new Date(options.examDate);
    if (!isNaN(parsedDate.getTime())) {
      subject.examDate = parsedDate;
    }
  }
  if (options.dailyStudyHours) {
    const hours = Number(options.dailyStudyHours);
    if (hours >= 0.5 && hours <= 24) {
      subject.dailyStudyHours = hours;
    }
  }
  await subject.save();

  const workflow = createExamRescueWorkflow({ llm: options.llm });

  const initialState = {
    userId: userId.toString(),
    subjectId: subjectId.toString(),
    subjectName: subject.name,
    examDate: subject.examDate,
    dailyStudyHours: subject.dailyStudyHours,
    sessionId: `exam_rescue_${subjectId}_${Date.now()}`,
  };

  const finalState = await workflow.run(initialState);

  if (finalState.status === 'failed' || (finalState.errors && finalState.errors.length > 0)) {
    const errorMsg = Array.isArray(finalState.errors) ? finalState.errors.join('; ') : 'Workflow execution encountered errors.';
    throw AppError.badRequest(`Exam Rescue Analysis failed: ${errorMsg}`);
  }

  const persistedPlan = await StudyPlan.findOne({
    _id: finalState.persistedPlanId,
    userId,
  }).populate('uploadedMaterialReferences', 'originalFilename fileType fileSize createdAt');

  return {
    studyPlan: persistedPlan,
    analysisSummary: finalState.analysisSummary,
    topics: finalState.analyzedTopics,
    schedule: finalState.studySchedule,
    recommendations: finalState.studyRecommendations,
    urgency: finalState.urgency,
    missingMaterials: finalState.missingMaterials,
  };
}

/**
 * Gets the active study plan for a subject.
 */
export async function getSubjectStudyPlan(userId, subjectId) {
  if (!userId || !subjectId) {
    throw AppError.badRequest('User ID and Subject ID are required.');
  }

  const plan = await StudyPlan.findOne({
    userId,
    subjectId,
    status: 'active',
  })
    .sort({ createdAt: -1 })
    .populate('uploadedMaterialReferences', 'originalFilename fileType fileSize createdAt');

  return plan;
}

/**
 * Toggles completion status of a topic in the study plan.
 */
export async function updateTopicProgress(userId, planId, topicId, completed = true) {
  const plan = await StudyPlan.findOne({ _id: planId, userId });
  if (!plan) {
    throw AppError.notFound('Study plan not found or access denied.');
  }

  const topicItem = plan.topics.id(topicId);
  if (!topicItem) {
    throw AppError.notFound('Topic item not found in study plan.');
  }

  topicItem.completed = Boolean(completed);
  topicItem.completedAt = completed ? new Date() : null;

  // Recalculate overall progress
  const totalItems = plan.topics.length + plan.schedule.length;
  const completedTopics = plan.topics.filter((t) => t.completed).length;
  const completedSchedule = plan.schedule.filter((s) => s.completed).length;

  plan.overallProgress = totalItems > 0 ? Math.round(((completedTopics + completedSchedule) / totalItems) * 100) : 0;
  await plan.save();

  return plan;
}

/**
 * Toggles completion status of a scheduled day in the timetable.
 */
export async function updateScheduleProgress(userId, planId, scheduleId, completed = true) {
  const plan = await StudyPlan.findOne({ _id: planId, userId });
  if (!plan) {
    throw AppError.notFound('Study plan not found or access denied.');
  }

  const scheduleItem = plan.schedule.id(scheduleId);
  if (!scheduleItem) {
    throw AppError.notFound('Schedule item not found in study plan.');
  }

  scheduleItem.completed = Boolean(completed);
  scheduleItem.completedAt = completed ? new Date() : null;

  // Recalculate overall progress
  const totalItems = plan.topics.length + plan.schedule.length;
  const completedTopics = plan.topics.filter((t) => t.completed).length;
  const completedSchedule = plan.schedule.filter((s) => s.completed).length;

  plan.overallProgress = totalItems > 0 ? Math.round(((completedTopics + completedSchedule) / totalItems) * 100) : 0;
  await plan.save();

  return plan;
}

export default {
  runExamRescueAnalysis,
  getSubjectStudyPlan,
  updateTopicProgress,
  updateScheduleProgress,
};
