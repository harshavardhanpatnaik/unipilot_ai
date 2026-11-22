import { verifyToken, extractToken } from '../utils/token.js';
import User from '../models/user.model.js';
import { AppError } from '../utils/AppError.js';

/**
 * Authentication Middleware.
 * Verifies JWT from secure HTTP-only cookie or Bearer header, validates tokenVersion against database,
 * resolves authenticated student user, and attaches trusted server-side identity to req.user.
 */
export async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);

    if (!token) {
      throw AppError.unauthorized(
        'Authentication required. Please log in to access this resource.',
        'AUTH_REQUIRED'
      );
    }

    // 1. Verify token signature and expiration
    const decoded = verifyToken(token);

    // 2. Verify user exists in database
    const user = await User.findById(decoded.id);
    if (!user) {
      throw AppError.unauthorized(
        'The user account associated with this session no longer exists.',
        'USER_NOT_FOUND'
      );
    }

    // 3. Verify user account status
    if (user.status !== 'active') {
      throw AppError.forbidden(
        'Your account has been deactivated. Please contact support.',
        'ACCOUNT_INACTIVE'
      );
    }

    // 4. Verify token revocation / session invalidation
    // If tokenVersion in JWT does not match current user.tokenVersion, session was revoked on logout
    if (decoded.tokenVersion !== undefined && decoded.tokenVersion !== (user.tokenVersion ?? 0)) {
      throw AppError.unauthorized(
        'This session has been logged out or revoked. Please log in again.',
        'TOKEN_REVOKED'
      );
    }

    // 5. Attach trusted server-side identity
    req.user = user;
    req.userId = user._id.toString();

    next();
  } catch (error) {
    next(error);
  }
}

export default authenticate;
