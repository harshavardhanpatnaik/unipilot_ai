import { Router } from 'express';
import examRescueController from '../controllers/examRescue.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// All exam rescue endpoints require authentication
router.use(authenticate);

// Workflow analysis & study plans
router.post('/analyze', examRescueController.runAnalysis);
router.get('/study-plan/:subjectId', examRescueController.getStudyPlan);
router.patch('/study-plan/:planId/topic/:topicId', examRescueController.updateTopicProgress);
router.patch('/study-plan/:planId/schedule/:scheduleId', examRescueController.updateScheduleProgress);

// Diagnostic Practice Quizzes & Evaluation
router.post('/quiz/generate', examRescueController.generateQuiz);
router.post('/quiz/submit', examRescueController.submitQuiz);
router.get('/quiz/:id', examRescueController.getQuiz);
router.get('/quizzes/:subjectId', examRescueController.getQuizzesBySubject);

export default router;

