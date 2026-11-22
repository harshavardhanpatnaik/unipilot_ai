import Subject from '../models/subject.model.js';
import Material from '../models/material.model.js';
import StudyPlan from '../models/studyPlan.model.js';
import Assessment from '../models/assessment.model.js';
import AppError from '../utils/AppError.js';

/**
 * Subject Management Service
 *
 * Implements prompts/REQUIREMENTS.md §4.A & prompts/DATABASE_SCHEMA.md §2.C
 * Enforces strict user tenancy isolation on all subject operations.
 */

/**
 * Creates a new subject for the authenticated student.
 */
export async function createSubject(userId, { name, code = '', description = '', examDate = null, dailyStudyHours = 3, targetGrade = '', semester = '' }) {
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    throw AppError.badRequest('Subject name is required.');
  }

  const hours = Number(dailyStudyHours) || 3;
  if (hours < 0.5 || hours > 24) {
    throw AppError.badRequest('Daily study hours must be between 0.5 and 24.');
  }

  let parsedDate = null;
  if (examDate) {
    parsedDate = new Date(examDate);
    if (isNaN(parsedDate.getTime())) {
      throw AppError.badRequest('Invalid exam date format.');
    }
  }

  const subject = await Subject.create({
    userId,
    name: name.trim(),
    code: code ? code.trim().toUpperCase() : '',
    description: description ? description.trim() : '',
    examDate: parsedDate,
    dailyStudyHours: hours,
    targetGrade: targetGrade ? targetGrade.trim() : '',
    semester: semester ? semester.trim() : '',
  });

  return subject;
}

/**
 * Lists all active and archived subjects for the user.
 */
export async function getSubjects(userId) {
  if (!userId) {
    throw AppError.unauthorized('Authentication required.');
  }
  return Subject.find({ userId }).sort({ createdAt: -1 });
}

/**
 * Gets a single subject by ID with ownership check.
 */
export async function getSubjectById(userId, subjectId) {
  if (!userId || !subjectId) {
    throw AppError.badRequest('User ID and Subject ID are required.');
  }

  const subject = await Subject.findOne({ _id: subjectId, userId });
  if (!subject) {
    throw AppError.notFound('Subject not found or access denied.');
  }
  return subject;
}

/**
 * Updates an existing subject.
 */
export async function updateSubject(userId, subjectId, updates = {}) {
  const allowedFields = ['name', 'code', 'description', 'examDate', 'dailyStudyHours', 'targetGrade', 'semester', 'status'];
  const updatePayload = {};

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      if (field === 'examDate' && updates[field]) {
        const d = new Date(updates[field]);
        if (isNaN(d.getTime())) {
          throw AppError.badRequest('Invalid exam date format.');
        }
        updatePayload[field] = d;
      } else if (field === 'dailyStudyHours') {
        const hours = Number(updates[field]);
        if (hours < 0.5 || hours > 24) {
          throw AppError.badRequest('Daily study hours must be between 0.5 and 24.');
        }
        updatePayload[field] = hours;
      } else {
        updatePayload[field] = updates[field];
      }
    }
  }

  const subject = await Subject.findOneAndUpdate(
    { _id: subjectId, userId },
    { $set: updatePayload },
    { new: true, runValidators: true }
  );

  if (!subject) {
    throw AppError.notFound('Subject not found or access denied.');
  }

  return subject;
}

/**
 * Deletes a subject and cascades deletion to materials, study plans, and assessments.
 */
export async function deleteSubject(userId, subjectId) {
  const subject = await Subject.findOneAndDelete({ _id: subjectId, userId });
  if (!subject) {
    throw AppError.notFound('Subject not found or access denied.');
  }

  // Cascading cleanup
  await Promise.all([
    Material.deleteMany({ subjectId, userId }),
    StudyPlan.deleteMany({ subjectId, userId }),
    Assessment.deleteMany({ subjectId, userId }),
  ]);

  return { message: 'Subject and all associated materials and study plans deleted successfully.' };
}

export default {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
};

