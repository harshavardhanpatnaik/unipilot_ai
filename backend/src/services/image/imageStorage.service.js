import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Base directory for all student generated imagery
export const UPLOAD_BASE_DIR = path.resolve(__dirname, '../../../uploads/images');

/**
 * Image Storage Service
 *
 * Implements Phase 4 Step 9 & 10 (Secure Image Storage & Multi-Tenant Isolation):
 * - Isolates stored files per authenticated user in uploads/images/<userId>
 * - Strictly protects against directory traversal attacks (CWE-22)
 * - Verifies image magic headers (PNG, JPEG, WebP) to prevent corrupt or spoofed payloads
 * - Securely saves buffers, streams files, and cleans up artifacts
 */

/**
 * Resolves and ensures the isolated directory for a given student.
 * @param {string} userId - Authenticated student ID
 * @returns {string} Absolute path to user's storage directory
 */
export function getUserImageDir(userId) {
  if (!userId) {
    throw AppError.badRequest('User ID is required for image storage.');
  }
  const userDir = path.join(UPLOAD_BASE_DIR, userId.toString());
  if (!fs.existsSync(userDir)) {
    fs.mkdirSync(userDir, { recursive: true, mode: 0o700 });
  }
  return userDir;
}

/**
 * Validates that a target file path resides strictly within the user's isolated directory.
 * @param {string} userId - Authenticated student ID
 * @param {string} targetPath - Target file path
 * @returns {boolean}
 */
export function isPathSafe(userId, targetPath) {
  const userDir = path.resolve(getUserImageDir(userId));
  const resolved = path.resolve(targetPath);
  return resolved.startsWith(userDir + path.sep);
}

/**
 * Validates image buffer magic numbers.
 * Supports PNG, JPEG, and WebP.
 * @param {Buffer} buffer
 * @returns {{ valid: boolean, format: string, mimeType: string }}
 */
export function validateImageMagicBytes(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 12) {
    return { valid: false, format: null, mimeType: null };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, format: 'png', mimeType: 'image/png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, format: 'jpeg', mimeType: 'image/jpeg' };
  }

  // WebP: 52 49 46 46 (RIFF) ... 57 45 42 50 (WEBP)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { valid: true, format: 'webp', mimeType: 'image/webp' };
  }

  return { valid: false, format: null, mimeType: null };
}

/**
 * Securely saves an image buffer to disk for a student.
 *
 * @param {string} userId - Authenticated student ID
 * @param {Buffer} imageBuffer - Raw image buffer
 * @param {object} [metadata={}] - Optional metadata (extension, jobId)
 * @returns {Promise<{ filename: string, localPath: string, fileSize: number, mimeType: string, format: string }>}
 */
export async function saveGeneratedImage(userId, imageBuffer, metadata = {}) {
  if (!imageBuffer || imageBuffer.length < 1024) {
    throw AppError.badRequest('Invalid or incomplete image data (file smaller than 1KB).');
  }

  const { valid, format, mimeType } = validateImageMagicBytes(imageBuffer);
  if (!valid) {
    throw AppError.badRequest('Downloaded file is not a valid recognized image format (PNG, JPEG, WebP).');
  }

  const userDir = getUserImageDir(userId);
  const randomSuffix = crypto.randomBytes(8).toString('hex');
  const jobIdPrefix = metadata.jobId ? `${metadata.jobId}_` : '';
  const filename = `${jobIdPrefix}${Date.now()}_${randomSuffix}.${format}`;
  const localPath = path.join(userDir, filename);

  if (!isPathSafe(userId, localPath)) {
    throw AppError.forbidden('Path traversal attempt detected in image storage.');
  }

  await fs.promises.writeFile(localPath, imageBuffer);
  logger.info(`[ImageStorage] Saved generated image for user ${userId}: ${filename} (${imageBuffer.length} bytes)`);

  return {
    filename,
    localPath,
    fileSize: imageBuffer.length,
    mimeType,
    format,
  };
}

/**
 * Retrieves a stored image for an authenticated student.
 * Validates ownership and path safety.
 *
 * @param {string} userId - Authenticated student ID
 * @param {string} filename - Stored image filename
 * @returns {Promise<{ localPath: string, mimeType: string, fileSize: number }>}
 */
export async function getStoredImage(userId, filename) {
  if (!filename || typeof filename !== 'string') {
    throw AppError.badRequest('Filename is required.');
  }

  // Prevent simple path traversal characters
  const safeFilename = path.basename(filename);
  const userDir = getUserImageDir(userId);
  const localPath = path.join(userDir, safeFilename);

  if (!isPathSafe(userId, localPath)) {
    throw AppError.forbidden('Access denied to requested file path.');
  }

  try {
    const stats = await fs.promises.stat(localPath);
    if (!stats.isFile()) {
      throw AppError.notFound('Requested image file not found.');
    }

    const ext = path.extname(safeFilename).toLowerCase();
    const mimeTypes = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
    };

    return {
      localPath,
      fileSize: stats.size,
      mimeType: mimeTypes[ext] || 'application/octet-stream',
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw AppError.notFound('Requested image file does not exist on disk.');
  }
}

/**
 * Safely removes a stored image file.
 * @param {string} userId
 * @param {string} filename
 */
export async function deleteStoredImage(userId, filename) {
  if (!filename) return false;
  try {
    const safeFilename = path.basename(filename);
    const localPath = path.join(getUserImageDir(userId), safeFilename);
    if (isPathSafe(userId, localPath) && fs.existsSync(localPath)) {
      await fs.promises.unlink(localPath);
      return true;
    }
  } catch (err) {
    logger.warn(`[ImageStorage] Failed to delete file ${filename}: ${err.message}`);
  }
  return false;
}

export default {
  UPLOAD_BASE_DIR,
  getUserImageDir,
  isPathSafe,
  validateImageMagicBytes,
  saveGeneratedImage,
  getStoredImage,
  deleteStoredImage,
};
