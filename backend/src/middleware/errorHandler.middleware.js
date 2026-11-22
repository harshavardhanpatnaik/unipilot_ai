import config from '../config/env.js';
import logger from '../utils/logger.js';
import { sendError } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';

/**
 * Centralized Error Handling Middleware
 * Catch-all for operational errors, validation errors, and unexpected exceptions.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected error occurred.';
  let details = err.details || null;

  // Handle malformed JSON body errors from express.json()
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400 && 'body' in err)) {
    statusCode = 400;
    code = 'MALFORMED_JSON';
    message = 'Request body contains invalid JSON.';
  }

  // Handle Mongoose CastError (e.g. invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid value for parameter: ${err.path}`;
  }

  // Handle Mongoose ValidationError
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 422;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed for one or more fields.';
    details = Object.keys(err.errors).reduce((acc, key) => {
      acc[key] = err.errors[key].message;
      return acc;
    }, {});
  }

  // Log error safely with redaction
  logger.error(`[Error Handler] ${code}: ${message}`, {
    requestId: req.id,
    url: req.originalUrl || req.url,
    method: req.method,
    statusCode,
    code,
    stack: !config.isProduction ? err.stack : undefined,
  });

  // In production, do not leak unexpected internal error messages or stack traces
  if (config.isProduction && statusCode === 500 && !(err instanceof AppError)) {
    message = 'An unexpected internal server error occurred.';
    details = null;
  }

  return sendError(res, {
    statusCode,
    code,
    message,
    details,
    requestId: req.id || req.headers?.['x-request-id'] || null,
  });
}

export default errorHandler;
