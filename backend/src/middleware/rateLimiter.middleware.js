import rateLimit from 'express-rate-limit';
import config from '../config/env.js';
import { sendError } from '../utils/response.js';

/**
 * Rate limiter middleware for authentication endpoints (login, register).
 * Prevents brute-force credential stuffing and password guessing.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // limit each IP to 15 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.isTest || config.isDevelopment, // Disable in test and development environments
  handler: (req, res) => {
    return sendError(res, {
      statusCode: 429,
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many authentication attempts from this IP. Please try again in 15 minutes.',
      requestId: req.id || null,
    });
  },
});

export default {
  authLimiter,
};

