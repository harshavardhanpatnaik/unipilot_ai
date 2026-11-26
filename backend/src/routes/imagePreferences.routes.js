import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import imagePreferencesController from '../controllers/imagePreferences.controller.js';

const router = Router();

router.use(authenticate);

router.get('/instructions', imagePreferencesController.getImageInstructions);
router.put('/instructions', imagePreferencesController.updateImageInstructions);
router.post('/feedback', imagePreferencesController.submitImageFeedback);

export default router;
