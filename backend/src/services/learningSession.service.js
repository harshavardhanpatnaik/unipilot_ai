import LearningSession from '../models/learningSession.model.js';
import GeneratedContent from '../models/generatedContent.model.js';
import Assessment from '../models/assessment.model.js';
import { extractDocumentContent } from './media/documentProcessor.js';
import { transcribeMedia } from './media/transcriptionService.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * Learning Session Service
 *
 * Implements prompts/REQUIREMENTS.md §5 & prompts/DATABASE_SCHEMA.md §2.H
 * Manages learning session lifecycle, multi-file uploads, text extraction,
 * and media transcription with strict tenancy isolation.
 */

/**
 * Creates a new learning session for the student.
 */
export async function createSession(userId, { title, description = '', subjectId = null }) {
  if (!userId) {
    throw AppError.unauthorized('Authentication required.');
  }

  if (!title || typeof title !== 'string' || title.trim().length === 0) {
    throw AppError.badRequest('Session title is required.');
  }

  const session = await LearningSession.create({
    userId,
    title: title.trim(),
    description: description ? description.trim() : '',
    subjectId: subjectId || null,
    materials: [],
    status: 'created',
  });

  return session;
}

/**
 * Lists all learning sessions for the student.
 */
export async function getSessions(userId) {
  if (!userId) {
    throw AppError.unauthorized('Authentication required.');
  }
  return LearningSession.find({ userId }).sort({ createdAt: -1 });
}

/**
 * Gets a single learning session with ownership check.
 */
export async function getSessionById(userId, sessionId) {
  if (!userId || !sessionId) {
    throw AppError.badRequest('User ID and Session ID are required.');
  }

  const session = await LearningSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw AppError.notFound('Learning session not found or access denied.');
  }
  return session;
}

/**
 * Deletes a session and cascades cleanup to generated content and assessments.
 */
export async function deleteSession(userId, sessionId) {
  const session = await LearningSession.findOneAndDelete({ _id: sessionId, userId });
  if (!session) {
    throw AppError.notFound('Learning session not found or access denied.');
  }

  await Promise.all([
    GeneratedContent.deleteMany({ sessionId, userId }),
    Assessment.deleteMany({ sessionId, userId }),
  ]);

  return { message: 'Learning session and all associated materials and deliverables deleted.' };
}

/**
 * Ingests and processes a file (document or audio/video) into a learning session.
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.sessionId
 * @param {object} [params.file] - Express multer file
 * @param {string} [params.fileType] - 'audio' | 'video' | 'pdf' | 'ppt' | 'notes'
 * @param {string} [params.textContent] - Direct text content
 * @param {string} [params.originalFilename]
 * @param {object} [params.mockTranscription] - Optional test mock
 * @returns {Promise<object>} Added material record
 */
export async function addMaterialToSession({
  userId,
  sessionId,
  file,
  fileType,
  textContent,
  originalFilename,
  mockTranscription = null,
}) {
  const session = await getSessionById(userId, sessionId);

  let filename = originalFilename || file?.originalname || `${fileType || 'material'}_document.txt`;
  let mimeType = file?.mimetype || 'text/plain';
  let size = file?.size || 0;
  let buffer = file?.buffer;

  if (!buffer && textContent) {
    buffer = Buffer.from(textContent, 'utf-8');
    size = buffer.length;
    if (!mimeType) mimeType = 'text/plain';
  }

  if (!buffer || buffer.length === 0) {
    throw AppError.badRequest('Material upload requires non-empty file data or textContent.');
  }

  // Check for duplicate file (same filename + fileSize + sessionId)
  const isDuplicate = session.materials.some(
    (m) => m.originalFilename === filename && m.fileSize === size
  );
  if (isDuplicate) {
    throw AppError.conflict(`File "${filename}" with same size already exists in this session.`);
  }

  const lowerName = filename.toLowerCase();
  let detectedType = fileType;

  if (!detectedType) {
    if (lowerName.endsWith('.pdf')) detectedType = 'pdf';
    else if (lowerName.endsWith('.ppt') || lowerName.endsWith('.pptx')) detectedType = 'ppt';
    else if (lowerName.endsWith('.mp3') || lowerName.endsWith('.wav') || lowerName.endsWith('.m4a')) detectedType = 'audio';
    else if (lowerName.endsWith('.mp4')) detectedType = 'video';
    else detectedType = 'notes';
  }

  let extractedText = '';
  let segments = [];
  let metadata = {};
  let status = 'completed';
  let processingError = '';

  try {
    if (detectedType === 'audio' || detectedType === 'video') {
      const transResult = await transcribeMedia(buffer, {
        userId,
        filename,
        mimeType,
        mockTranscription,
      });
      extractedText = transResult.extractedText;
      segments = transResult.segments;
      metadata = transResult.metadata;
    } else {
      const docResult = await extractDocumentContent(buffer, mimeType, filename);
      extractedText = docResult.extractedText;
      segments = docResult.segments;
      metadata = docResult.metadata;
    }
  } catch (procErr) {
    logger.warn(`Material processing warning on ${filename}: ${procErr.message}`);
    status = 'failed';
    processingError = procErr.message;
    // If it was a mock or fallback text
    if (buffer.length > 0) {
      extractedText = buffer.toString('utf-8').slice(0, 5000);
      status = extractedText.length > 0 ? 'completed' : 'failed';
    }
  }

  const materialRecord = {
    originalFilename: filename,
    fileType: detectedType,
    mimeType,
    fileSize: size,
    extractedText,
    segments,
    metadata,
    processingStatus: status,
    processingError,
  };

  session.materials.push(materialRecord);
  session.status = 'ready';
  await session.save();

  return session.materials[session.materials.length - 1];
}

/**
 * Deletes a material from a session.
 * Returns the updated session for frontend sync.
 */
export async function deleteSessionMaterial(userId, sessionId, materialId) {
  const session = await getSessionById(userId, sessionId);
  session.materials = session.materials.filter((m) => m._id.toString() !== materialId.toString());
  await session.save();
  return session;
}

/**
 * Retrieves all generated deliverables for a session.
 */
export async function getSessionDeliverables(userId, sessionId, contentType = null) {
  await getSessionById(userId, sessionId); // Verifies ownership

  const query = { userId, sessionId };
  if (contentType) query.contentType = contentType;

  return GeneratedContent.find(query).sort({ createdAt: -1 });
}

export default {
  createSession,
  getSessions,
  getSessionById,
  deleteSession,
  addMaterialToSession,
  deleteSessionMaterial,
  getSessionDeliverables,
};

