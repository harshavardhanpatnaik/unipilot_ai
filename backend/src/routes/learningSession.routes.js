import { Router } from 'express';
import learningSessionController from '../controllers/learningSession.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// All learning session routes require authentication
router.use(authenticate);

// Session CRUD
router.post('/', learningSessionController.createSession);
router.get('/', learningSessionController.getSessions);
router.get('/:id', learningSessionController.getSessionById);
router.delete('/:id', learningSessionController.deleteSession);

// Materials management inside session
router.post(
  '/:id/materials',
  learningSessionController.uploadMediaMiddleware,
  learningSessionController.uploadMaterial
);
router.delete('/:id/materials/:materialId', learningSessionController.deleteMaterial);

// LangGraph AI processing workflow
router.post('/:id/process', learningSessionController.processSession);
router.get('/:id/status', learningSessionController.getSessionStatus);
router.get('/:id/deliverables', learningSessionController.getDeliverables);

// Quality resource generators & viva practice
router.post('/:id/flashcards/generate', learningSessionController.generateFlashcards);
router.post('/:id/viva/generate', learningSessionController.generateViva);
router.post('/:id/viva/evaluate', learningSessionController.evaluateViva);

// Practice test & evaluation
router.post('/:id/quiz/start', learningSessionController.startQuiz);
router.post('/:id/quiz/submit', learningSessionController.submitQuiz);

export default router;

