import examRescueService from '../services/examRescue.service.js';
import assessmentService from '../services/assessment.service.js';
import { sendSuccess } from '../utils/response.js';

export async function runAnalysis(req, res, next) {
  try {
    const { subjectId, examDate, dailyStudyHours } = req.body;
    const result = await examRescueService.runExamRescueAnalysis(
      req.user._id,
      subjectId,
      { examDate, dailyStudyHours }
    );
    sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: 'Exam Rescue analysis completed successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function getStudyPlan(req, res, next) {
  try {
    const plan = await examRescueService.getSubjectStudyPlan(
      req.user._id,
      req.params.subjectId
    );
    sendSuccess(res, {
      statusCode: 200,
      data: plan,
      message: 'Study plan retrieved successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTopicProgress(req, res, next) {
  try {
    const { planId, topicId } = req.params;
    const { completed } = req.body;
    const updated = await examRescueService.updateTopicProgress(
      req.user._id,
      planId,
      topicId,
      completed
    );
    sendSuccess(res, {
      statusCode: 200,
      data: updated,
      message: 'Topic progress updated successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function updateScheduleProgress(req, res, next) {
  try {
    const { planId, scheduleId } = req.params;
    const { completed } = req.body;
    const updated = await examRescueService.updateScheduleProgress(
      req.user._id,
      planId,
      scheduleId,
      completed
    );
    sendSuccess(res, {
      statusCode: 200,
      data: updated,
      message: 'Schedule progress updated successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function generateQuiz(req, res, next) {
  try {
    const { subjectId, topic, questionCount, studyPlanId } = req.body;
    const quiz = await assessmentService.generateQuiz({
      userId: req.user._id,
      subjectId,
      topic,
      questionCount,
      studyPlanId,
    });
    sendSuccess(res, {
      statusCode: 201,
      data: quiz,
      message: 'Diagnostic practice quiz generated successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function submitQuiz(req, res, next) {
  try {
    const { assessmentId, answers } = req.body;
    const evaluated = await assessmentService.submitQuizAnswers({
      userId: req.user._id,
      assessmentId,
      answers,
    });
    sendSuccess(res, {
      statusCode: 200,
      data: evaluated,
      message: 'Practice quiz evaluated successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function getQuiz(req, res, next) {
  try {
    const quiz = await assessmentService.getQuizById(req.user._id, req.params.id);
    sendSuccess(res, {
      statusCode: 200,
      data: quiz,
      message: 'Quiz retrieved successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function getQuizzesBySubject(req, res, next) {
  try {
    const quizzes = await assessmentService.getQuizHistory(
      req.user._id,
      req.params.subjectId
    );
    sendSuccess(res, {
      statusCode: 200,
      data: quizzes,
      message: 'Quiz history retrieved successfully',
    });
  } catch (err) {
    next(err);
  }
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
