import { AppError } from '../utils/AppError.js';

const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

/**
 * Validates registration input.
 */
export function validateRegister(req, res, next) {
  const { name, email, password } = req.body || {};
  const errors = {};

  // Name validation
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.name = 'Full name is required.';
  } else if (name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  } else if (name.trim().length > 60) {
    errors.name = 'Full name must not exceed 60 characters.';
  }

  // Email validation
  if (!email || typeof email !== 'string' || email.trim().length === 0) {
    errors.email = 'Email address is required.';
  } else if (!emailRegex.test(email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }

  // Password validation: min 8 chars, 1 uppercase, 1 lowercase, 1 number
  if (!password || typeof password !== 'string') {
    errors.password = 'Password is required.';
  } else {
    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    } else if (!/[A-Z]/.test(password)) {
      errors.password = 'Password must contain at least one uppercase letter.';
    } else if (!/[a-z]/.test(password)) {
      errors.password = 'Password must contain at least one lowercase letter.';
    } else if (!/[0-9]/.test(password)) {
      errors.password = 'Password must contain at least one number.';
    }
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Registration validation failed.', 422, 'VALIDATION_ERROR', errors));
  }

  req.body.name = name.trim();
  req.body.email = email.trim().toLowerCase();
  next();
}

/**
 * Validates login input.
 */
export function validateLogin(req, res, next) {
  const { email, password } = req.body || {};
  const errors = {};

  if (!email || typeof email !== 'string' || email.trim().length === 0) {
    errors.email = 'Email address is required.';
  } else if (!emailRegex.test(email.trim())) {
    errors.email = 'Please provide a valid email format.';
  }

  if (!password || typeof password !== 'string' || password.length === 0) {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    return next(new AppError('Login validation failed.', 422, 'VALIDATION_ERROR', errors));
  }

  req.body.email = email.trim().toLowerCase();
  next();
}

export default {
  validateRegister,
  validateLogin,
};

