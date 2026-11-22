import crypto from 'crypto';
import logger, { redactSensitiveData } from '../utils/logger.js';

/**
 * Request logging middleware.
 * Assigns a unique correlation ID (x-request-id) and safely logs incoming requests.
 * Redacts any sensitive headers, query parameters, and payload data.
 */
export function requestLogger(req, res, next) {
  // Use existing correlation ID or generate a new UUID
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;

    const logData = {
      requestId,
      method: req.method,
      url: req.originalUrl || req.url,
      statusCode,
      durationMs: duration,
      ip: req.ip || req.socket.remoteAddress,
      query: redactSensitiveData(req.query),
    };

    if (statusCode >= 500) {
      logger.error(`HTTP ${req.method} ${req.originalUrl || req.url} ${statusCode} (${duration}ms)`, logData);
    } else if (statusCode >= 400) {
      logger.warn(`HTTP ${req.method} ${req.originalUrl || req.url} ${statusCode} (${duration}ms)`, logData);
    } else {
      logger.info(`HTTP ${req.method} ${req.originalUrl || req.url} ${statusCode} (${duration}ms)`, logData);
    }
  });

  next();
}

export default requestLogger;

