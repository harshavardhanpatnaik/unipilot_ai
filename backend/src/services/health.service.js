import config from '../config/env.js';
import { getDatabaseStatus } from '../config/database.js';

const startTime = Date.now();

/**
 * Health check service
 * Gathers system and dependency health information.
 */
export function getHealthStatus() {
  const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);
  const dbStatus = getDatabaseStatus();

  return {
    status: 'healthy',
    service: 'unipilot-backend',
    version: '0.1.0',
    environment: config.env,
    uptimeSeconds,
    timestamp: new Date().toISOString(),
    database: {
      status: dbStatus.state,
      connected: dbStatus.isConnected,
    },
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      memoryUsageMb: {
        rss: Math.round(process.memoryUsage().rss / (1024 * 1024)),
        heapTotal: Math.round(process.memoryUsage().heapTotal / (1024 * 1024)),
        heapUsed: Math.round(process.memoryUsage().heapUsed / (1024 * 1024)),
      },
    },
  };
}

export default {
  getHealthStatus,
};

