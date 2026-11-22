import fs from 'fs';
import googleFlowAutomationService from '../services/image/googleFlowAutomation.service.js';
import browserAutomationService from '../services/image/browserAutomation.service.js';
import * as googleFlowAuthService from '../services/image/googleFlowAuth.service.js';
import GoogleFlowSession from '../models/googleFlowSession.model.js';
import { sendSuccess } from '../utils/response.js';
import AppError from '../utils/AppError.js';

/**
 * Image Job Controller
 *
 * Implements Phase 4 REST APIs:
 * - POST /api/v1/image-jobs (Create & launch async generation)
 * - GET /api/v1/image-jobs (List recent jobs)
 * - GET /api/v1/image-jobs/:id (Get job status and logs)
 * - POST /api/v1/image-jobs/:id/cancel (Cancel generation)
 * - GET /api/v1/image-jobs/:id/image/:index? (Stream authenticated image binary)
 * - POST /api/v1/image-jobs/:id/approve (Backward compatible approval endpoint)
 */

export async function createImageJob(req, res, next) {
  try {
    const gfStatus = await googleFlowAuthService.getSessionStatus(req.user._id);
    const isGfConnected = gfStatus && gfStatus.connected;

    if (req.body.requireGoogleFlow && !isGfConnected) {
      throw AppError.badRequest(
        'Google Flow account is not connected. Please connect your Google account in Settings before generating images.',
        'AUTH_REQUIRED'
      );
    }

    let job;
    if (isGfConnected && req.body.provider !== 'diagram_engine' && req.body.provider !== 'dall-e-3') {
      job = await googleFlowAutomationService.createImageJob(req.user._id, req.body);
    } else {
      job = await browserAutomationService.createImageJob(req.user._id, req.body);
    }

    sendSuccess(res, {
      statusCode: 201,
      data: job,
      message: 'Image generation job created.',
    });
  } catch (err) {
    next(err);
  }
}

export async function listImageJobs(req, res, next) {
  try {
    const jobs = await googleFlowAutomationService.listImageJobs(req.user._id, req.query);
    sendSuccess(res, {
      statusCode: 200,
      data: jobs,
      message: 'Image jobs retrieved successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getImageJob(req, res, next) {
  try {
    const job = await googleFlowAutomationService.getImageJobStatus(req.user._id, req.params.id);
    sendSuccess(res, {
      statusCode: 200,
      data: job,
      message: 'Image job status retrieved.',
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelImageJob(req, res, next) {
  try {
    const result = await googleFlowAutomationService.cancelImageJob(req.user._id, req.params.id);
    sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: 'Image job cancelled.',
    });
  } catch (err) {
    next(err);
  }
}

export async function approveImageJob(req, res, next) {
  try {
    const job = await browserAutomationService.approveImageJob(
      req.user._id,
      req.params.id,
      req.body
    );
    sendSuccess(res, {
      statusCode: 200,
      data: job,
      message: 'Image job approved and processing resumed.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getJobImage(req, res, next) {
  try {
    const imageIndex = req.params.index ? parseInt(req.params.index, 10) : 0;
    const { localPath, mimeType, filename } = await googleFlowAutomationService.getJobImageFile(
      req.user._id,
      req.params.id,
      imageIndex
    );

    if (!fs.existsSync(localPath)) {
      throw AppError.notFound('Image file not found on disk.');
    }

    res.setHeader('Content-Type', mimeType || 'image/png');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    res.setHeader('Cache-Control', 'private, max-age=86400');

    const stream = fs.createReadStream(localPath);
    stream.on('error', (err) => next(err));
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}

export default {
  createImageJob,
  listImageJobs,
  getImageJob,
  cancelImageJob,
  approveImageJob,
  getJobImage,
};
