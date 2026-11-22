import path from 'path';
import fs from 'fs';
import Material from '../models/material.model.js';
import Subject from '../models/subject.model.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';
import { PDFParse } from 'pdf-parse';

/**
 * Material Service
 *
 * Implements prompts/REQUIREMENTS.md §4.B & prompts/DATABASE_SCHEMA.md §2.E
 * Handles document upload, text extraction, syllabus/PYQ ingestion, and tenancy isolation.
 */

/**
 * Robustly extracts text from file buffer.
 * Supports PDF, TXT, MD, JSON.
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @param {string} originalFilename
 * @returns {Promise<{ extractedText: string, pageCount: number, wordCount: number }>}
 */
export async function extractTextFromBuffer(buffer, mimeType = 'text/plain', originalFilename = '') {
  if (!buffer || buffer.length === 0) {
    return { extractedText: '', pageCount: 0, wordCount: 0 };
  }

  const isPdf =
    mimeType === 'application/pdf' ||
    originalFilename.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    try {
      const parser = new PDFParse({ data: buffer });
      const result = await parser.getText();
      const text = result?.text ? result.text.trim() : '';
      const pageCount = result?.total || 1;
      const wordCount = text.length > 0 ? text.split(/\s+/).filter(Boolean).length : 0;
      return { extractedText: text, pageCount, wordCount };
    } catch (pdfErr) {
      logger.warn(`PDFParse error on ${originalFilename}, attempting raw text decoding: ${pdfErr.message}`);
      // Fallback in case it's a text-based mock PDF or UTF-8 payload
      const text = buffer.toString('utf-8').trim();
      const wordCount = text.length > 0 ? text.split(/\s+/).filter(Boolean).length : 0;
      return { extractedText: text, pageCount: 1, wordCount };
    }
  }

  // Text, Markdown, CSV, JSON
  const text = buffer.toString('utf-8').trim();
  const wordCount = text.length > 0 ? text.split(/\s+/).filter(Boolean).length : 0;
  return { extractedText: text, pageCount: 1, wordCount };
}

/**
 * Uploads and processes an academic document (syllabus, PYQ, or study notes).
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.subjectId
 * @param {string} params.fileType - 'syllabus' | 'pyq' | 'notes' | 'other'
 * @param {object} [params.file] - Express multer file { originalname, buffer, mimetype, size }
 * @param {string} [params.textContent] - Direct text content alternative
 * @param {string} [params.originalFilename]
 * @param {string} [params.examYear]
 * @param {string} [params.term]
 * @returns {Promise<Material>}
 */
export async function uploadMaterial({
  userId,
  subjectId,
  fileType,
  file,
  textContent,
  originalFilename,
  examYear = '',
  term = '',
}) {
  if (!userId || !subjectId) {
    throw AppError.badRequest('User ID and Subject ID are required to upload material.');
  }

  // Verify subject exists and belongs to student
  const subject = await Subject.findOne({ _id: subjectId, userId });
  if (!subject) {
    throw AppError.notFound('Subject not found or does not belong to the current user.');
  }

  const validTypes = ['syllabus', 'pyq', 'notes', 'other'];
  if (!validTypes.includes(fileType)) {
    throw AppError.badRequest(`Invalid file type "${fileType}". Must be one of: ${validTypes.join(', ')}`);
  }

  let filename = originalFilename || file?.originalname || `${fileType}_document.txt`;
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

  const { extractedText, pageCount, wordCount } = await extractTextFromBuffer(
    buffer,
    mimeType,
    filename
  );

  const material = await Material.create({
    userId,
    subjectId,
    originalFilename: filename,
    fileType,
    mimeType,
    fileSize: size,
    extractedText,
    metadata: {
      pageCount,
      wordCount,
      examYear,
      term,
    },
    processingStatus: extractedText ? 'completed' : 'failed',
    processingError: extractedText ? '' : 'No readable text content extracted from document.',
  });

  return material;
}

/**
 * Retrieves all materials for a subject belonging to the user.
 * @param {string} userId
 * @param {string} subjectId
 * @returns {Promise<Material[]>}
 */
export async function getMaterialsBySubject(userId, subjectId) {
  if (!userId || !subjectId) {
    throw AppError.badRequest('User ID and Subject ID are required.');
  }
  return Material.find({ userId, subjectId }).sort({ createdAt: -1 });
}

/**
 * Deletes a material with ownership check.
 * @param {string} userId
 * @param {string} materialId
 * @returns {Promise<{ message: string }>}
 */
export async function deleteMaterial(userId, materialId) {
  const material = await Material.findOneAndDelete({ _id: materialId, userId });
  if (!material) {
    throw AppError.notFound('Material not found or access denied.');
  }
  return { message: 'Material successfully deleted.' };
}

/**
 * Builds structured academic context from uploaded materials.
 * Distinguishes syllabus from previous question papers.
 * Preserves exact file source attribution.
 * @param {string} userId
 * @param {string} subjectId
 * @returns {Promise<{
 *   syllabusText: string,
 *   pyqTexts: Array<{ filename: string, examYear: string, text: string }>,
 *   notesText: string,
 *   allMaterials: Array<Material>,
 *   hasSyllabus: boolean,
 *   hasPyq: boolean
 * }>}
 */
export async function buildSubjectMaterialContext(userId, subjectId) {
  const materials = await Material.find({
    userId,
    subjectId,
    processingStatus: 'completed',
  });

  const syllabi = materials.filter((m) => m.fileType === 'syllabus');
  const pyqs = materials.filter((m) => m.fileType === 'pyq');
  const notes = materials.filter((m) => m.fileType === 'notes');

  let syllabusText = '';
  for (const s of syllabi) {
    if (s.extractedText) {
      syllabusText += `\n--- SYLLABUS DOCUMENT: ${s.originalFilename} ---\n${s.extractedText}\n`;
    }
  }

  const pyqTexts = pyqs
    .filter((p) => Boolean(p.extractedText))
    .map((p) => ({
      filename: p.originalFilename,
      examYear: p.metadata?.examYear || '',
      term: p.metadata?.term || '',
      text: p.extractedText,
    }));

  let notesText = '';
  for (const n of notes) {
    if (n.extractedText) {
      notesText += `\n--- STUDY NOTES: ${n.originalFilename} ---\n${n.extractedText}\n`;
    }
  }

  return {
    syllabusText: syllabusText.trim(),
    pyqTexts,
    notesText: notesText.trim(),
    allMaterials: materials,
    hasSyllabus: syllabi.length > 0 && syllabusText.length > 0,
    hasPyq: pyqTexts.length > 0,
  };
}

export default {
  extractTextFromBuffer,
  uploadMaterial,
  getMaterialsBySubject,
  deleteMaterial,
  buildSubjectMaterialContext,
};

