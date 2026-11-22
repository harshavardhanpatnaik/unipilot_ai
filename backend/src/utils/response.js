/**
 * Standardized API Response Helpers
 * Follows the API specification defined in prompts/API_DOCUMENTATION.md
 */

/**
 * Sends a standardized success response.
 *
 * @param {import('express').Response} res
 * @param {object} options
 * @param {number} [options.statusCode=200] - HTTP status code
 * @param {any} [options.data=null] - Payload data
 * @param {string} [options.message='Success'] - Human-readable success message
 * @param {object} [options.meta=null] - Optional pagination or metadata
 */
export function sendSuccess(res, { statusCode = 200, data = null, message = 'Success', meta = null } = {}) {
  const response = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };

  if (meta) {
    response.meta = meta;
  }

  return res.status(statusCode).json(response);
}

/**
 * Sends a standardized error response.
 *
 * @param {import('express').Response} res
 * @param {object} options
 * @param {number} [options.statusCode=500] - HTTP status code
 * @param {string} [options.code='INTERNAL_ERROR'] - Machine-readable error code
 * @param {string} [options.message='Internal server error'] - Human-readable error message
 * @param {any} [options.details=null] - Safe validation or error details (no secrets!)
 * @param {string} [options.requestId=null] - Correlation / Request ID
 */
export function sendError(res, {
  statusCode = 500,
  code = 'INTERNAL_ERROR',
  message = 'Internal server error',
  details = null,
  requestId = null,
} = {}) {
  const response = {
    success: false,
    error: {
      code,
      message,
      details,
      requestId,
    },
    timestamp: new Date().toISOString(),
  };

  return res.status(statusCode).json(response);
}

