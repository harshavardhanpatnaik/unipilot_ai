import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import * as googleFlowController from '../controllers/googleFlow.controller.js';

const router = Router();

// All Google Flow routes strictly require student authentication
router.use(authenticate);

// Get current Google Flow connection status
router.get('/status', googleFlowController.getStatus);

// Initiate manual authentication in visible browser window
router.post('/connect', googleFlowController.connect);

// Verify authentic session in dedicated profile
router.post('/verify', googleFlowController.verify);

// Disconnect account and permanently delete session credentials
router.post('/disconnect', googleFlowController.disconnect);

// Cancel active authentication attempt
router.post('/cancel', googleFlowController.cancel);

export default router;
