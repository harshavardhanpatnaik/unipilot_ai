import User from '../models/user.model.js';
import { generateToken } from '../utils/token.js';
import { AppError } from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * Registers a new student user account.
 *
 * @param {object} params
 * @param {string} params.name
 * @param {string} params.email
 * @param {string} params.password
 * @returns {Promise<{ user: object, token: string }>}
 */
export async function register({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  // Check for duplicate account
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw AppError.conflict(
      'An account with this email address already exists.',
      'EMAIL_ALREADY_EXISTS'
    );
  }

  // Hash password securely using bcrypt (12 rounds)
  const passwordHash = await User.hashPassword(password);

  // Create user record
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    status: 'active',
    tokenVersion: 0,
  });

  logger.info(`New student registered successfully: ${user._id} (${user.email})`);

  const token = generateToken(user);
  return {
    user: user.toSafeJSON(),
    token,
  };
}

/**
 * Authenticates user credentials and issues an access token.
 *
 * @param {object} params
 * @param {string} params.email
 * @param {string} params.password
 * @returns {Promise<{ user: object, token: string }>}
 */
export async function login({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  // Explicitly select passwordHash for verification
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    // Generic error message to prevent email enumeration
    throw AppError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw AppError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  if (user.status !== 'active') {
    throw AppError.forbidden(
      'Your account is currently inactive. Please contact support.',
      'ACCOUNT_INACTIVE'
    );
  }

  logger.info(`Student logged in successfully: ${user._id} (${user.email})`);

  const token = generateToken(user);
  return {
    user: user.toSafeJSON(),
    token,
  };
}

/**
 * Logs out a student and revokes all active JWT tokens by incrementing tokenVersion.
 *
 * @param {string} userId
 */
export async function logoutUser(userId) {
  if (!userId) return;
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
  logger.info(`Student logged out and active tokens revoked for user: ${userId}`);
}

/**
 * Retrieves the current authenticated student profile.
 *
 * @param {string} userId
 * @returns {Promise<object>}
 */
export async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw AppError.notFound('Student account not found.', 'USER_NOT_FOUND');
  }
  return user.toSafeJSON();
}

export default {
  register,
  login,
  logoutUser,
  getProfile,
};
