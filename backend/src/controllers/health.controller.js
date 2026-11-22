import { getHealthStatus } from '../services/health.service.js';
import { sendSuccess } from '../utils/response.js';

/**
 * Controller for health check endpoints.
 */
export function checkHealth(req, res) {
  const healthData = getHealthStatus();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'UniPilot AI Backend service is healthy',
    data: healthData,
  });
}

/**
 * Lightweight ping endpoint.
 */
export function ping(req, res) {
  return res.status(200).send('pong');
}

export default {
  checkHealth,
  ping,
};

