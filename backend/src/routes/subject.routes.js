import { Router } from 'express';
import subjectController from '../controllers/subject.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// All subject routes require authentication
router.use(authenticate);

router.post('/', subjectController.createSubject);
router.get('/', subjectController.getSubjects);
router.get('/:id', subjectController.getSubjectById);
router.patch('/:id', subjectController.updateSubject);
router.delete('/:id', subjectController.deleteSubject);

export default router;

