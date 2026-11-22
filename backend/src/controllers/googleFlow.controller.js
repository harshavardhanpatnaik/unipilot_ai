import { sendSuccess } from '../utils/response.js';
import * as googleFlowAuthService from '../services/image/googleFlowAuth.service.js';
import AppError from '../utils/AppError.js';

/**
 * GET /api/v1/google-flow/status
 * Retrieves safe Google Flow connection information for the authenticated student.
 */
export async function getStatus(req, res, next) {
  try {
    const status = await googleFlowAuthService.getSessionStatus(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      data: status,
      message: 'Google Flow connection status retrieved successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/google-flow/connect
 * Initiates the manual authentication workflow in a visible browser window.
 */
export async function connect(req, res, next) {
  try {
    const status = await googleFlowAuthService.startConnection(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      data: status,
      message: 'Google Flow connection initiated. Complete sign-in in the opened browser window.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/google-flow/disconnect
 * Disconnects the student's Google Flow account and deletes encrypted session state.
 */
export async function disconnect(req, res, next) {
  try {
    const status = await googleFlowAuthService.disconnectSession(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      data: status,
      message: 'Google Flow account disconnected successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/google-flow/verify
 * Inspects the dedicated profile for authentic Google session cookies.
 * Transitions to 'connected' only if authentic Google cookies are found.
 */
export async function verify(req, res, next) {
  try {
    const result = await googleFlowAuthService.verifySession(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/google-flow/cancel
 * Cancels an in-progress connection attempt.
 */
export async function cancel(req, res, next) {
  try {
    const status = await googleFlowAuthService.cancelConnection(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      data: status,
      message: 'Connection process cancelled.',
    });
  } catch (err) {
    next(err);
  }
}

export default {
  getStatus,
  connect,
  verify,
  disconnect,
  cancel,
};
