import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireOwnership } from '../middleware/ownership.middleware.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

/**
 * Test endpoint simulating user-isolated protected resource.
 * Enforces ownership verification to ensure Student A cannot access Student B's data.
 */
router.get(
  '/:userId',
  authenticate,
  requireOwnership((req) => req.params.userId, 'student data'),
  (req, res) => {
    return sendSuccess(res, {
      message: 'Access granted to owner student data.',
      data: {
        ownerId: req.params.userId,
        accessedBy: req.userId,
        secretStudyNotes: 'Evidence-based exam notes for authenticated user',
      },
    });
  }
);

export default router;

