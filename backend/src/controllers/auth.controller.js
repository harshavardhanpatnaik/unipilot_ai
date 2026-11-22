import authService from '../services/auth.service.js';
import { attachAuthCookie, clearAuthCookie, extractToken, verifyToken } from '../utils/token.js';
import { sendSuccess } from '../utils/response.js';

/**
 * Controller handling user registration.
 */
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const { user, token } = await authService.register({ name, email, password });

    // Set secure HTTP-only cookie
    attachAuthCookie(res, token);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Student registration completed successfully.',
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Controller handling user login.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const { user, token } = await authService.login({ email, password });

    // Set secure HTTP-only cookie
    attachAuthCookie(res, token);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Logged in successfully.',
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Controller handling user logout.
 * Clears HTTP-only cookie and revokes/invalidates all active JWT tokens in the database.
 */
export async function logout(req, res, next) {
  try {
    // Extract token to identify and revoke user session in database
    const token = extractToken(req);
    if (token) {
      try {
        const decoded = verifyToken(token);
        if (decoded?.id) {
          await authService.logoutUser(decoded.id);
        }
      } catch {
        // Token was already expired or invalid; proceed to clear cookie
      }
    }

    clearAuthCookie(res);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Logged out successfully. Active sessions revoked.',
      data: null,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Controller returning the current authenticated student profile.
 */
export async function getMe(req, res) {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Current student profile retrieved.',
    data: {
      user: req.user.toSafeJSON(),
    },
  });
}

export default {
  register,
  login,
  logout,
  getMe,
};
