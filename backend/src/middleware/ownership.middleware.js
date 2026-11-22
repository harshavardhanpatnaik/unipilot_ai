import { checkOwnership } from '../utils/authorization.js';
import { AppError } from '../utils/AppError.js';

/**
 * Middleware factory to ensure that an authenticated user can only access resources they own.
 *
 * @param {function(import('express').Request): string} getResourceOwnerIdFn - Function extracting owner ID from request
 * @param {string} [resourceName='resource']
 */
export function requireOwnership(getResourceOwnerIdFn, resourceName = 'resource') {
  return (req, res, next) => {
    try {
      if (!req.user || !req.userId) {
        throw AppError.unauthorized('Authentication required before checking authorization.', 'AUTH_REQUIRED');
      }

      const resourceOwnerId = getResourceOwnerIdFn(req);
      if (!resourceOwnerId) {
        throw AppError.badRequest(`Cannot verify ownership: missing ${resourceName} owner reference.`);
      }

      checkOwnership(resourceOwnerId, req.userId, resourceName);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export default requireOwnership;

