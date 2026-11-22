import crypto from 'crypto';
import config from '../config/env.js';
import AppError from './AppError.js';

/**
 * BYOK Secret Encryption Utility (AES-256-GCM)
 *
 * SECURITY COMPLIANCE (prompts/SECURITY.md §2):
 * 1. API keys are encrypted at rest using AES-256-GCM.
 * 2. Master key is loaded from backend environment (outside database).
 * 3. Unique random IV (12 bytes, NIST recommended for GCM) generated per encryption.
 * 4. Authentication tag verifies cipher integrity and authenticity.
 * 5. Plaintext keys are never logged or stored.
 */

const ALGORITHM = config.encryption.algorithm || 'aes-256-gcm';
const IV_LENGTH_BYTES = 12; // 96 bits for GCM

/**
 * Resolves and validates the 32-byte master encryption key buffer.
 * @returns {Buffer} 32-byte Buffer
 */
function getMasterKeyBuffer() {
  const hexKey = config.encryption.key;
  if (!hexKey || typeof hexKey !== 'string') {
    throw AppError.internal('Master encryption key is not configured.');
  }

  // Key should be 64 hex characters (32 bytes / 256 bits)
  const buffer = Buffer.from(hexKey, 'hex');
  if (buffer.length !== 32) {
    throw AppError.internal('Master encryption key must be exactly 32 bytes (64 hex characters).');
  }

  return buffer;
}

/**
 * Encrypts an API key using AES-256-GCM.
 * @param {string} plainTextApiKey - Plaintext API key to encrypt
 * @returns {{ encryptedApiKey: string, iv: string, authTag: string, algorithm: string }}
 */
export function encryptApiKey(plainTextApiKey) {
  if (!plainTextApiKey || typeof plainTextApiKey !== 'string') {
    throw AppError.badRequest('API key must be a non-empty string.');
  }

  const masterKey = getMasterKeyBuffer();
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);

  let encrypted = cipher.update(plainTextApiKey, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return {
    encryptedApiKey: encrypted,
    iv: iv.toString('hex'),
    authTag,
    algorithm: ALGORITHM,
  };
}

/**
 * Decrypts an encrypted API key using AES-256-GCM and its authentication tag.
 * @param {string} encryptedApiKey - Ciphertext in hex
 * @param {string} ivHex - Initialization vector in hex
 * @param {string} authTagHex - Authentication tag in hex
 * @returns {string} Plaintext API key
 */
export function decryptApiKey(encryptedApiKey, ivHex, authTagHex) {
  if (!encryptedApiKey || !ivHex || !authTagHex) {
    throw AppError.internal('Incomplete encryption metadata for credential decryption.');
  }

  try {
    const masterKey = getMasterKeyBuffer();
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, masterKey, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedApiKey, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (err) {
    // Never expose crypto internals or key fragments in error messages
    throw AppError.internal('Failed to decrypt API key credential. The key may have been corrupted or invalidated.');
  }
}

/**
 * Encrypts arbitrary text or serialized JSON using AES-256-GCM.
 * @param {string} plainText - Plaintext string to encrypt
 * @returns {{ ciphertext: string, iv: string, authTag: string, algorithm: string }}
 */
export function encryptData(plainText) {
  if (!plainText || typeof plainText !== 'string') {
    throw AppError.badRequest('Data to encrypt must be a non-empty string.');
  }

  const masterKey = getMasterKeyBuffer();
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);

  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return {
    ciphertext: encrypted,
    iv: iv.toString('hex'),
    authTag,
    algorithm: ALGORITHM,
  };
}

/**
 * Decrypts ciphertext using AES-256-GCM and its authentication tag.
 * @param {string} ciphertextHex - Ciphertext in hex
 * @param {string} ivHex - Initialization vector in hex
 * @param {string} authTagHex - Authentication tag in hex
 * @returns {string} Plaintext string
 */
export function decryptData(ciphertextHex, ivHex, authTagHex) {
  if (!ciphertextHex || !ivHex || !authTagHex) {
    throw AppError.internal('Incomplete encryption metadata for data decryption.');
  }

  try {
    const masterKey = getMasterKeyBuffer();
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, masterKey, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(ciphertextHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (err) {
    throw AppError.internal('Failed to decrypt data payload. The data may have been corrupted or invalidated.');
  }
}

/**
 * Creates a safe masked display hint for an API key.
 * Shows only the last 4 characters if long enough, otherwise masked dots.
 * @param {string} apiKey - Plaintext key
 * @returns {string} Safe masked string, e.g. "••••••••4f2b"
 */
export function maskApiKey(apiKey) {
  if (!apiKey || typeof apiKey !== 'string') {
    return '••••••••';
  }

  const trimmed = apiKey.trim();
  if (trimmed.length <= 8) {
    return '••••••••';
  }

  const suffix = trimmed.slice(-4);
  return `••••••••${suffix}`;
}

export default {
  encryptApiKey,
  decryptApiKey,
  encryptData,
  decryptData,
  maskApiKey,
};

