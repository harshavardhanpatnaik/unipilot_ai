import fs from 'fs';
import path from 'path';
import { validateImageMagicBytes, saveGeneratedImage } from './imageStorage.service.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';

/**
 * Google Flow Image Download & Verification Service
 *
 * Implements Phase 4 Step 9 (Download generated image & Validation):
 * - Validates that downloaded files are non-empty and uncorrupted.
 * - Strictly verifies image headers (PNG, JPEG, WebP).
 * - Enforces minimum size thresholds to reject empty or truncated files.
 * - Explicitly rejects placeholders, mock SVGs, or external Unsplash links.
 * - Integrates with secure per-user storage.
 */

// List of prohibited mock domains/patterns
const FORBIDDEN_PLACEHOLDER_PATTERNS = [
  'images.unsplash.com',
  'placeholder.com',
  'via.placeholder',
  'dummyimage.com',
  'data:image/svg+xml;utf8,<svg',
];

/**
 * Verifies that a generated image source is not a known placeholder or mock.
 * @param {string} source - URL, path, or data URI
 */
export function assertNotPlaceholder(source) {
  if (!source || typeof source !== 'string') return;
  for (const pattern of FORBIDDEN_PLACEHOLDER_PATTERNS) {
    if (source.includes(pattern)) {
      throw AppError.badRequest(
        `Invalid image: detected forbidden placeholder or mock source (${pattern}). Real generated imagery is required.`
      );
    }
  }
}

/**
 * Validates and processes a downloaded image file from a temporary path.
 *
 * @param {string} userId - Authenticated student ID
 * @param {string} tempFilePath - Path to temporary downloaded file
 * @param {object} [metadata={}] - Additional job metadata
 * @returns {Promise<{ filename: string, localPath: string, fileSize: number, mimeType: string, format: string }>}
 */
export async function processDownloadedImageFile(userId, tempFilePath, metadata = {}) {
  if (!tempFilePath || !fs.existsSync(tempFilePath)) {
    throw AppError.badRequest('Downloaded image file does not exist on disk.');
  }

  const stats = await fs.promises.stat(tempFilePath);
  if (stats.size < 1024) {
    throw AppError.badRequest(
      `Downloaded image file is too small (${stats.size} bytes). Minimum expected image size is 1KB.`
    );
  }

  const buffer = await fs.promises.readFile(tempFilePath);
  const { valid, format, mimeType } = validateImageMagicBytes(buffer);

  if (!valid) {
    throw AppError.badRequest('Downloaded image contains invalid or corrupt header magic numbers.');
  }

  // Save to isolated user storage
  const saved = await saveGeneratedImage(userId, buffer, metadata);

  // Clean up temporary download file
  try {
    await fs.promises.unlink(tempFilePath);
  } catch (err) {
    logger.warn(`[GoogleFlowDownload] Could not delete temp file ${tempFilePath}: ${err.message}`);
  }

  return saved;
}

/**
 * Validates and processes an in-memory image buffer.
 *
 * @param {string} userId - Authenticated student ID
 * @param {Buffer} buffer - Image buffer
 * @param {object} [metadata={}] - Additional job metadata
 * @returns {Promise<{ filename: string, localPath: string, fileSize: number, mimeType: string, format: string }>}
 */
export async function processImageBuffer(userId, buffer, metadata = {}) {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw AppError.badRequest('Invalid image buffer provided.');
  }

  if (buffer.length < 1024) {
    throw AppError.badRequest(`Image buffer is too small (${buffer.length} bytes). Minimum expected is 1KB.`);
  }

  const { valid, format, mimeType } = validateImageMagicBytes(buffer);
  if (!valid) {
    throw AppError.badRequest('Image buffer contains invalid or unrecognized magic bytes.');
  }

  return await saveGeneratedImage(userId, buffer, metadata);
}

export default {
  assertNotPlaceholder,
  processDownloadedImageFile,
  processImageBuffer,
};
