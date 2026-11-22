import { AppError } from './AppError.js';

/**
 * Reusable ownership verification utility.
 * Enforces strict user-level data isolation as mandated by prompts/SECURITY.md.
 *
 * @param {string|object} resourceOwnerId - User ID associated with the target resource
 * @param {string|object} authenticatedUserId - Current authenticated user ID
 * @param {string} [resourceName='resource'] - Name of resource for error message context
 * @throws {AppError} 403 Forbidden if user is not the owner
 */
export function checkOwnership(resourceOwnerId, authenticatedUserId, resourceName = 'resource') {
  if (!resourceOwnerId || !authenticatedUserId) {
    throw AppError.forbidden('Ownership verification failed: missing identifiers.', 'FORBIDDEN_RESOURCE');
  }

  const ownerStr = resourceOwnerId.toString();
  const authStr = authenticatedUserId.toString();

  if (ownerStr !== authStr) {
    throw AppError.forbidden(
      `Access denied: You do not have permission to access or modify this ${resourceName}.`,
      'FORBIDDEN_RESOURCE'
    );
  }

  return true;
}

export default {
  checkOwnership,
};

