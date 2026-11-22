import http from 'http';
import app from './app.js';
import config from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import logger from './utils/logger.js';

let server;

async function startServer() {
  try {
    // Create HTTP server
    server = http.createServer(app);

    server.listen(config.port, () => {
      logger.info(`====================================================`);
      logger.info(`UniPilot AI Backend running in [${config.env}] mode`);
      logger.info(`Server URL:   ${config.appUrl}`);
      logger.info(`API Base:     ${config.appUrl}${config.apiPrefix}`);
      logger.info(`Health Check: ${config.appUrl}${config.apiPrefix}/health`);
      logger.info(`====================================================`);
    });

    server.on('error', (error) => {
      if (error.syscall !== 'listen') {
        throw error;
      }
      if (error.code === 'EADDRINUSE') {
        logger.warn(`Port ${config.port} is temporarily busy. Retrying in 1s...`);
        setTimeout(() => {
          server.close();
          server.listen(config.port);
        }, 1000);
        return;
      }
      logger.error(`Server failed to start on port ${config.port}:`, error);
      process.exit(1);
    });

    // Connect to MongoDB
    connectDatabase().catch((error) => {
      logger.warn(`Initial MongoDB connection failed: ${error.message}`);
    });
  } catch (error) {
    logger.error('Failed to initialize server:', error);
    process.exit(1);
  }
}

/**
 * Handles graceful shutdown by closing server and database connections.
 */
async function handleShutdown(signal) {
  logger.info(`Received ${signal}. Initiating graceful shutdown...`);

  const shutdownTimeout = setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing process exit.');
    process.exit(1);
  }, 10000);

  try {
    if (server) {
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
      if (typeof server.closeIdleConnections === 'function') {
        server.closeIdleConnections();
      }
      await new Promise((resolve) => {
        server.close((err) => {
          if (err) {
            logger.error('Error closing HTTP server:', err);
          } else {
            logger.info('HTTP server closed successfully');
          }
          resolve();
        });
      });
    }

    await disconnectDatabase();
    clearTimeout(shutdownTimeout);
    logger.info('Graceful shutdown completed successfully.');
    process.exit(0);
  } catch (error) {
    clearTimeout(shutdownTimeout);
    logger.error('Error during shutdown:', error);
    process.exit(1);
  }
}

// Attach lifecycle signal handlers
process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
process.once('SIGUSR2', () => {
  if (server) {
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    server.close(() => {
      process.kill(process.pid, 'SIGUSR2');
    });
  } else {
    process.kill(process.pid, 'SIGUSR2');
  }
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception detected:', error);
  handleShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection detected:', reason);
  handleShutdown('unhandledRejection');
});

startServer();

export { server };
