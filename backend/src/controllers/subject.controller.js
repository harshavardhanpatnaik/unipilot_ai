import subjectService from '../services/subject.service.js';
import { sendSuccess } from '../utils/response.js';

export async function createSubject(req, res, next) {
  try {
    const subject = await subjectService.createSubject(req.user._id, req.body);
    sendSuccess(res, { statusCode: 201, data: subject, message: 'Subject created successfully' });
  } catch (err) {
    next(err);
  }
}

export async function getSubjects(req, res, next) {
  try {
    const subjects = await subjectService.getSubjects(req.user._id);
    sendSuccess(res, { statusCode: 200, data: subjects, message: 'Subjects retrieved successfully' });
  } catch (err) {
    next(err);
  }
}

export async function getSubjectById(req, res, next) {
  try {
    const subject = await subjectService.getSubjectById(req.user._id, req.params.id);
    sendSuccess(res, { statusCode: 200, data: subject, message: 'Subject retrieved successfully' });
  } catch (err) {
    next(err);
  }
}

export async function updateSubject(req, res, next) {
  try {
    const subject = await subjectService.updateSubject(req.user._id, req.params.id, req.body);
    sendSuccess(res, { statusCode: 200, data: subject, message: 'Subject updated successfully' });
  } catch (err) {
    next(err);
  }
}

export async function deleteSubject(req, res, next) {
  try {
    const result = await subjectService.deleteSubject(req.user._id, req.params.id);
    sendSuccess(res, { statusCode: 200, data: result, message: 'Subject deleted successfully' });
  } catch (err) {
    next(err);
  }
}

export default {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
};
