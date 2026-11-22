import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import config from './config/env.js';
import requestLogger from './middleware/logging.middleware.js';
import notFoundHandler from './middleware/notFound.middleware.js';
import errorHandler from './middleware/errorHandler.middleware.js';
import apiRouter from './routes/index.js';
import { checkHealth } from './controllers/health.controller.js';

/**
 * Express application factory.
 * Prepares all middleware, routing, and error-handling without binding to a network port.
 */
export function createApp() {
  const app = express();

  // Security HTTP headers
  app.use(helmet());

  // Cookie parsing for secure HTTP-only auth cookies
  app.use(cookieParser());

  // CORS configuration
  app.use(cors(config.cors));

  // Safe request logging & correlation ID (before body parsers so req.id is always available)
  app.use(requestLogger);

  // Request body parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Root health check endpoint (convenience for monitoring/load balancers)
  app.get('/health', checkHealth);

  // Mount API v1 router
  app.use(config.apiPrefix, apiRouter);

  // Centralized 404 handler for unrecognized routes
  app.use(notFoundHandler);

  // Centralized error handler
  app.use(errorHandler);

  return app;
}

export const app = createApp();
export default app;
