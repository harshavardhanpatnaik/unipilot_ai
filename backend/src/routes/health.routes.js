import { Router } from 'express';
import { checkHealth, ping } from '../controllers/health.controller.js';

const router = Router();

router.get('/', checkHealth);
router.get('/ping', ping);

export default router;

