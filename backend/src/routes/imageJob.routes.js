import { Router } from 'express';
import imageJobController from '../controllers/imageJob.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

// List recent image jobs
router.get('/', imageJobController.listImageJobs);

// Create new image generation job
router.post('/', imageJobController.createImageJob);

// Get status and logs of a specific job
router.get('/:id', imageJobController.getImageJob);

// Cancel an active generation job
router.post('/:id/cancel', imageJobController.cancelImageJob);

// Stream authenticated image binary (first image or specific index)
router.get('/:id/image', imageJobController.getJobImage);
router.get('/:id/image/:index', imageJobController.getJobImage);

// Legacy approval endpoint (backward-compatible)
router.post('/:id/approve', imageJobController.approveImageJob);

export default router;
