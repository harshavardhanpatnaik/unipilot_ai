import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateSaveConfig, validateTestConnection } from '../validators/llm.validator.js';
import * as llmController from '../controllers/llm.controller.js';

const router = Router();

// Public metadata routes for supported providers
router.get('/providers', llmController.getProviders);
router.get('/providers/:providerId/models', llmController.getProviderModels);

// All subsequent BYOK routes require student authentication
router.use(authenticate);

// Live provider model discovery (uses student's saved key when required)
router.get('/providers/:providerId/live-models', llmController.getLiveProviderModels);

// Student configuration routes
router.get('/config', llmController.getUserConfigs);
router.post('/config', validateSaveConfig, llmController.saveConfig);
router.delete('/config/:providerId', llmController.deleteConfig);
router.delete('/config', llmController.deleteConfig);
router.post('/config/active', llmController.setActiveConfig);

// Connection test route
router.post('/test-connection', validateTestConnection, llmController.testConnection);

export default router;

