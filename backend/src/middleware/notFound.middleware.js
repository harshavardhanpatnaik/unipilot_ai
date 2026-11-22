import { AppError } from '../utils/AppError.js';

/**
 * 404 Not Found Middleware.
 * Catches unhandled routes and forwards an AppError to the centralized error handler.
 */
export function notFoundHandler(req, res, next) {
  const message = `Route not found: ${req.method} ${req.originalUrl || req.url}`;
  next(new AppError(message, 404, 'NOT_FOUND'));
}

export default notFoundHandler;

