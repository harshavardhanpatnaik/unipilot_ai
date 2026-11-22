import learningSessionService from '../services/learningSession.service.js';
import lectureLearningService from '../services/lectureLearning.service.js';
import { submitQuizAnswers } from '../services/assessment.service.js';
import LearningSession from '../models/learningSession.model.js';
import executionTracker from '../ai/graph/executionTracker.js';
import { sendSuccess } from '../utils/response.js';
import multer from 'multer';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

// Configure multer memory storage for session uploads (PDF, PPTX, MP3, WAV, M4A, MP4, TXT)
const allowedMimeTypes = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
  'application/vnd.ms-powerpoint': ['.ppt'],
  'audio/mpeg': ['.mp3'],
  'audio/wav': ['.wav', '.wave'],
  'audio/mp4': ['.m4a'],
  'audio/x-m4a': ['.m4a'],
  'video/mp4': ['.mp4'],
  'text/plain': ['.txt', '.md', '.markdown'],
  'text/markdown': ['.md', '.markdown'],
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB per .env.example
    files: 10, // Max 10 files per upload
  },
  fileFilter: (req, file, cb) => {
    // Check MIME type first
    const allowedExtensions = allowedMimeTypes[file.mimetype];
    if (!allowedExtensions) {
      return cb(new AppError(`Unsupported file type "${file.mimetype}". Allowed: PDF, PPTX, PPT, MP3, WAV, M4A, MP4, TXT, MD.`, 400));
    }

    // Validate extension matches MIME type
    const fileExt = file.originalname.toLowerCase().match(/\.[^.]+$/);
    if (!fileExt || !allowedExtensions.includes(fileExt[0])) {
      return cb(new AppError(`File extension "${fileExt?.[0] || 'unknown'}" does not match file type "${file.mimetype}".`, 400));
    }

    cb(null, true);
  },
});

// Support multiple files (max 10) under field name 'files'
export const uploadMediaMiddleware = upload.array('files', 10);

export async function createSession(req, res, next) {
  try {
    const session = await learningSessionService.createSession(req.user._id, req.body);
    sendSuccess(res, {
      statusCode: 201,
      data: session,
      message: 'Learning session created successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function getSessions(req, res, next) {
  try {
    const sessions = await learningSessionService.getSessions(req.user._id);
    sendSuccess(res, {
      statusCode: 200,
      data: sessions,
      message: 'Learning sessions retrieved successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function getSessionById(req, res, next) {
  try {
    const session = await learningSessionService.getSessionById(req.user._id, req.params.id);
    sendSuccess(res, {
      statusCode: 200,
      data: session,
      message: 'Learning session retrieved successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteSession(req, res, next) {
  try {
    const result = await learningSessionService.deleteSession(req.user._id, req.params.id);
    sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: 'Learning session deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadMaterial(req, res, next) {
  try {
    const { fileType, textContent, originalFilename } = req.body;
    const files = req.files;

    if ((!files || files.length === 0) && !textContent) {
      return next(new AppError('No files or textContent uploaded.', 400));
    }

    if (!files || files.length === 0) {
      // Direct textContent or transcript upload
      const material = await learningSessionService.addMaterialToSession({
        userId: req.user._id,
        sessionId: req.params.id,
        fileType,
        textContent,
        originalFilename,
      });

      return sendSuccess(res, {
        statusCode: 201,
        data: material,
        message: 'Material processed into session successfully',
      });
    }

    const materials = [];
    for (const file of files) {
      const material = await learningSessionService.addMaterialToSession({
        userId: req.user._id,
        sessionId: req.params.id,
        file,
        fileType,
        textContent,
        originalFilename: originalFilename || file.originalname,
      });
      materials.push(material);
    }

    sendSuccess(res, {
      statusCode: 201,
      data: materials.length === 1 ? materials[0] : materials,
      message: `${materials.length} material(s) uploaded and processed into session successfully`,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteMaterial(req, res, next) {
  try {
    const session = await learningSessionService.deleteSessionMaterial(
      req.user._id,
      req.params.id,
      req.params.materialId
    );
    sendSuccess(res, {
      statusCode: 200,
      data: session,
      message: 'Material deleted from session successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function processSession(req, res, next) {
  try {
    const sessionId = req.params.id;
    const userId = req.user._id;
    const isAsync = req.query.async === 'true' || req.body?.async === true;

    // Check duplicate running execution
    const existing = executionTracker.getExecutionStatus(sessionId, userId);
    if (existing && existing.status === 'running') {
      return sendSuccess(res, {
        statusCode: 200,
        data: {
          executionId: sessionId,
          status: 'running',
          currentStep: existing.currentStep || 'running',
          alreadyRunning: true,
        },
        message: 'Workflow execution is already running for this session.',
      });
    }

    const session = await LearningSession.findOne({ _id: sessionId, userId });
    if (!session) {
      throw AppError.notFound('Learning session not found or access denied.');
    }

    if (!session.materials || session.materials.length === 0) {
      throw AppError.badRequest('Session must have at least one uploaded material to generate learning resources.');
    }

    if (isAsync) {
      // Set session to processing state
      session.status = 'processing';
      await session.save();

      // Register active execution tracking
      executionTracker.startExecution(sessionId, userId, 'lecture_learning_workflow');

      // Kick off asynchronously in background
      lectureLearningService.runLectureLearningWorkflow(userId, sessionId).catch((err) => {
        logger.error(`[SessionController] Async workflow failed for session ${sessionId}: ${err.message}`);
      });

      return sendSuccess(res, {
        statusCode: 202,
        data: {
          executionId: sessionId,
          status: 'running',
          currentStep: 'started',
        },
        message: 'Lecture-to-Learning workflow started asynchronously.',
      });
    }

    // Synchronous execution fallback
    const deliverables = await lectureLearningService.runLectureLearningWorkflow(userId, sessionId);

    sendSuccess(res, {
      statusCode: 200,
      data: deliverables,
      message: 'Lecture-to-Learning workflow completed successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function getSessionStatus(req, res, next) {
  try {
    const userId = req.user._id;
    const sessionId = req.params.id;
    const session = await LearningSession.findOne({ _id: sessionId, userId });
    if (!session) {
      throw AppError.notFound('Learning session not found or access denied.');
    }

    const execution = executionTracker.getExecutionStatus(sessionId, userId);
    const status = execution?.status || session.status || 'idle';
    const currentStep = execution?.currentStep || session.status;
    const logs = execution?.logs || [];
    const error =
      execution?.result?.error ||
      (session.status === 'failed' ? 'Workflow execution encountered an error.' : null);

    sendSuccess(res, {
      statusCode: 200,
      data: {
        sessionId,
        status,
        sessionStatus: session.status,
        currentStep,
        logs,
        error,
        updatedAt: execution?.updatedAt || session.updatedAt,
      },
      message: 'Session status retrieved successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function generateFlashcards(req, res, next) {
  try {
    const flashcards = await lectureLearningService.generateSessionFlashcards(
      req.user._id,
      req.params.id,
      req.body
    );

    sendSuccess(res, {
      statusCode: 200,
      data: flashcards,
      message: 'Flashcards generated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function generateViva(req, res, next) {
  try {
    const questions = await lectureLearningService.generateSessionVivaQuestions(
      req.user._id,
      req.params.id,
      req.body
    );

    sendSuccess(res, {
      statusCode: 200,
      data: questions,
      message: 'Oral viva questions generated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function evaluateViva(req, res, next) {
  try {
    const evaluation = await lectureLearningService.evaluateSessionVivaAnswer(
      req.user._id,
      req.params.id,
      req.body
    );

    sendSuccess(res, {
      statusCode: 200,
      data: evaluation,
      message: 'Viva answer evaluated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getDeliverables(req, res, next) {
  try {
    const deliverables = await lectureLearningService.getSessionDeliverablesBundle(
      req.user._id,
      req.params.id
    );

    sendSuccess(res, {
      statusCode: 200,
      data: deliverables,
      message: 'Session learning deliverables retrieved successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function startQuiz(req, res, next) {
  try {
    const quiz = await lectureLearningService.startSessionQuiz(
      req.user._id,
      req.params.id,
      req.body
    );

    sendSuccess(res, {
      statusCode: 201,
      data: quiz,
      message: 'Session practice quiz started successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function submitQuiz(req, res, next) {
  try {
    const { assessmentId, answers } = req.body;
    const evaluated = await submitQuizAnswers({
      userId: req.user._id,
      assessmentId,
      answers,
    });

    sendSuccess(res, {
      statusCode: 200,
      data: evaluated,
      message: 'Quiz evaluated successfully',
    });
  } catch (err) {
    next(err);
  }
}

export default {
  uploadMediaMiddleware,
  createSession,
  getSessions,
  getSessionById,
  deleteSession,
  uploadMaterial,
  deleteMaterial,
  processSession,
  getSessionStatus,
  generateFlashcards,
  generateViva,
  evaluateViva,
  getDeliverables,
  startQuiz,
  submitQuiz,
};

