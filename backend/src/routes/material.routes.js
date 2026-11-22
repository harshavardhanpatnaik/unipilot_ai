import { Router } from 'express';
import materialController from '../controllers/material.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// All material operations require authentication
router.use(authenticate);

router.post(
  '/upload',
  materialController.uploadMiddleware,
  materialController.uploadMaterial
);
router.post(
  '/upload/:subjectId',
  materialController.uploadMiddleware,
  materialController.uploadMaterial
);
router.get('/subject/:subjectId', materialController.getMaterials);
router.delete('/:id', materialController.deleteMaterial);

export default router;

