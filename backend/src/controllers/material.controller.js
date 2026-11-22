import materialService from '../services/material.service.js';
import { sendSuccess } from '../utils/response.js';
import multer from 'multer';
import AppError from '../utils/AppError.js';

// Configure multer memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMime = [
      'application/pdf',
      'text/plain',
      'text/markdown',
      'application/json',
      'text/csv',
    ];
    if (
      allowedMime.includes(file.mimetype) ||
      file.originalname.match(/\.(pdf|txt|md|markdown|json|csv)$/i)
    ) {
      cb(null, true);
    } else {
      cb(new AppError('Unsupported file format. Please upload PDF, TXT, or MD files.', 400));
    }
  },
});

export const uploadMiddleware = upload.single('file');

export async function uploadMaterial(req, res, next) {
  try {
    const { subjectId, fileType, textContent, originalFilename, examYear, term } = req.body;

    const material = await materialService.uploadMaterial({
      userId: req.user._id,
      subjectId: subjectId || req.params.subjectId,
      fileType: fileType || req.body.type || 'syllabus',
      file: req.file,
      textContent,
      originalFilename,
      examYear,
      term,
    });

    sendSuccess(res, {
      statusCode: 201,
      data: material,
      message: 'Material uploaded and processed successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function getMaterials(req, res, next) {
  try {
    const subjectId = req.params.subjectId || req.query.subjectId;
    const materials = await materialService.getMaterialsBySubject(req.user._id, subjectId);
    sendSuccess(res, {
      statusCode: 200,
      data: materials,
      message: 'Materials retrieved successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteMaterial(req, res, next) {
  try {
    const result = await materialService.deleteMaterial(req.user._id, req.params.id);
    sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: 'Material deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

export default {
  uploadMiddleware,
  uploadMaterial,
  getMaterials,
  deleteMaterial,
};
