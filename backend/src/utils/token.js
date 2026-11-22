import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import { AppError } from './AppError.js';

export const AUTH_COOKIE_NAME = 'unipilot_auth_token';

/**
 * Generates a signed JWT access token for an authenticated user.
 * Embeds tokenVersion to enable instantaneous session invalidation / token revocation on logout.
 *
 * @param {object} user - User document or safe user object
 * @returns {string} Signed JWT token
 */
export function generateToken(user) {
  const userId = user.id || user._id?.toString();
  if (!userId) {
    throw new Error('User ID is required to generate authentication token.');
  }

  const payload = {
    id: userId,
    email: user.email,
    tokenVersion: user.tokenVersion ?? 0,
  };

  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn || '7d',
    issuer: 'unipilot-ai',
    audience: 'unipilot-client',
  });
}

/**
 * Verifies a JWT token.
 *
 * @param {string} token
 * @returns {object} Decoded token payload
 * @throws {AppError} if token is invalid or expired
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwt.secret, {
      issuer: 'unipilot-ai',
      audience: 'unipilot-client',
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw AppError.unauthorized('Your session has expired. Please log in again.', 'TOKEN_EXPIRED');
    }
    throw AppError.unauthorized('Invalid authentication token.', 'TOKEN_INVALID');
  }
}

/**
 * Extracts authentication token from incoming request.
 * Prioritizes secure HTTP-only cookie, falling back to Authorization Bearer header.
 *
 * @param {import('express').Request} req
 * @returns {string|null}
 */
export function extractToken(req) {
  // 1. Check secure HTTP-only cookie
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }

  // 2. Fall back to Authorization Bearer header (for API / testing tools)
  const authHeader = req.headers?.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  return null;
}

/**
 * Attaches the auth JWT as a secure, HTTP-only cookie to the response.
 *
 * @param {import('express').Response} res
 * @param {string} token
 */
export function attachAuthCookie(res, token) {
  const isProduction = config.isProduction;

  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction, // HTTPS required in production
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
    path: '/',
  });
}

/**
 * Clears the auth cookie from the response.
 *
 * @param {import('express').Response} res
 */
export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: config.isProduction ? 'strict' : 'lax',
    path: '/',
  });
}

export default {
  AUTH_COOKIE_NAME,
  generateToken,
  verifyToken,
  extractToken,
  attachAuthCookie,
  clearAuthCookie,
};
