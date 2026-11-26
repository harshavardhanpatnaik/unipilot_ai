import { Router } from 'express';
import config from '../config/env.js';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import llmRoutes from './llm.routes.js';
import aiRoutes from './ai.routes.js';
import subjectRoutes from './subject.routes.js';
import materialRoutes from './material.routes.js';
import examRescueRoutes from './examRescue.routes.js';
import learningSessionRoutes from './learningSession.routes.js';
import conversationRoutes from './conversation.routes.js';
import imageJobRoutes from './imageJob.routes.js';
import imagePreferencesRoutes from './imagePreferences.routes.js';
import googleFlowRoutes from './googleFlow.routes.js';
import testOwnershipRoutes from './testOwnership.routes.js';

const apiRouter = Router();

// Health check routes mounted at /api/v1/health
apiRouter.use('/health', healthRoutes);

// Authentication routes mounted at /api/v1/auth
apiRouter.use('/auth', authRoutes);

// BYOK LLM Provider routes mounted at /api/v1/llm
apiRouter.use('/llm', llmRoutes);

// Shared AI Infrastructure routes mounted at /api/v1/ai
apiRouter.use('/ai', aiRoutes);

// Subjects management routes mounted at /api/v1/subjects
apiRouter.use('/subjects', subjectRoutes);

// Materials upload and management routes mounted at /api/v1/materials
apiRouter.use('/materials', materialRoutes);

// Exam Rescue Agent routes mounted at /api/v1/exam-rescue
apiRouter.use('/exam-rescue', examRescueRoutes);

// Lecture-to-Learning Agent routes mounted at /api/v1/learning-sessions
apiRouter.use('/learning-sessions', learningSessionRoutes);

// User Interaction Academic Assistant routes mounted at /api/v1/conversations
apiRouter.use('/conversations', conversationRoutes);

// Browser Automation & Image Generation routes mounted at /api/v1/image-jobs
apiRouter.use('/image-jobs', imageJobRoutes);

// Image Style Instructions & Feedback Learning routes mounted at /api/v1/images
apiRouter.use('/images', imagePreferencesRoutes);

// Google Flow Authentication & Session routes mounted at /api/v1/google-flow
apiRouter.use('/google-flow', googleFlowRoutes);

// Test-only endpoint strictly isolated to automated test execution (NEVER mounted in development or production)
if (config.isTest) {
  apiRouter.use('/test-user-data', testOwnershipRoutes);
}

export default apiRouter;
