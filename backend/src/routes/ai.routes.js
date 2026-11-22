import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import * as aiController from '../controllers/ai.controller.js';

const router = Router();

// All AI routes require student authentication
router.use(authenticate);

// Status and capabilities
router.get('/status', aiController.getAIStatus);

// Test inference using BYOK credentials
router.post('/test-inference', aiController.testInference);

// Workflow execution tracking
router.get('/executions', aiController.getUserExecutions);
router.get('/executions/:sessionId', aiController.getExecutionStatus);

// Educational visual/diagram generation
router.post('/generate-visual', aiController.generateVisual);

export default router;

