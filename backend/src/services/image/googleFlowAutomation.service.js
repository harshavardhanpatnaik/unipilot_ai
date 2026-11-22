import { spawn } from 'child_process';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import readline from 'readline';
import ImageJob from '../../models/imageJob.model.js';
import GoogleFlowSession from '../../models/googleFlowSession.model.js';
import { getUserProfileDir } from './googleFlowAuth.service.js';
import { validateGenerationParams } from './googleFlowImageGeneration.service.js';
import { processDownloadedImageFile, assertNotPlaceholder } from './googleFlowDownload.service.js';
import { getUserImageDir } from './imageStorage.service.js';
import AppError from '../../utils/AppError.js';
import logger from '../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RUNNER_SCRIPT_PATH = path.resolve(__dirname, '../../automation/google_flow_runner.py');

// Concurrency & process registry: userId -> childProcess
const activeProcesses = new Map();

/**
 * Resolves Python command ('py' on Windows, 'python3' on POSIX).
 */
function resolvePythonCmd() {
  return process.platform === 'win32' ? 'py' : 'python3';
}

/**
 * Google Flow Automation & Orchestration Service
 *
 * Implements Phase 4 End-to-End Image Generation Automation:
 * - Reuses student's Phase 3 dedicated isolated profile (~/.unipilot/profiles/<userId>)
 * - Enforces pre-flight authentication check (rejects disconnected/expired sessions)
 * - Enforces single-job concurrency per student to avoid profile lock collisions
 * - Manages non-blocking async execution and live status streaming
 * - Safely downloads, validates, and stores generated images
 */

/**
 * Initiates an image generation job for an authenticated student.
 *
 * @param {string} userId - Authenticated student ID
 * @param {object} payload - { prompt, model, aspectRatio, imageCount, conversationId }
 * @returns {Promise<object>} Created ImageJob record
 */
export async function createImageJob(userId, payload = {}) {
  if (!userId) {
    throw AppError.unauthorized('Authentication required to generate images.');
  }

  // 1. Parameter Validation
  const validatedParams = validateGenerationParams(payload);

  // 2. Pre-flight Session Check: Verify student has an active, authenticated Google Flow session
  const session = await GoogleFlowSession.findOne({ userId });
  if (!session || session.status !== 'connected') {
    throw AppError.badRequest(
      'Google Flow account is not connected. Please connect your Google account in Settings before generating images.',
      'AUTH_REQUIRED'
    );
  }

  // 3. Concurrency check: Ensure student doesn't have an active generation currently running
  const existingActiveJob = await ImageJob.findOne({
    userId,
    status: {
      $in: [
        'ready',
        'preparing',
        'opening_flow',
        'configuring',
        'submitting_prompt',
        'generating',
        'downloading',
        'saving_result',
      ],
    },
  });

  if (existingActiveJob) {
    throw AppError.badRequest(
      'An image generation job is already in progress for your account. Please wait for it to complete.',
      'CONCURRENT_JOB_LIMIT'
    );
  }

  // 4. Create persistent ImageJob in 'preparing' state
  const job = await ImageJob.create({
    userId,
    conversationId: payload.conversationId || null,
    prompt: validatedParams.prompt,
    model: validatedParams.model,
    aspectRatio: validatedParams.aspectRatio,
    imageCount: validatedParams.imageCount,
    mode: 'image',
    agent: false,
    status: 'preparing',
    provider: 'google_flow',
    logs: [
      {
        status: 'preparing',
        message: 'Image generation request queued and initialized.',
      },
    ],
  });

  logger.info(`[GoogleFlowAutomation] Student ${userId} initiated job ${job._id} with model "${validatedParams.model}"`);

  // 5. Trigger asynchronous processing in background (non-blocking)
  const isTest = process.env.NODE_ENV === 'test';
  const shouldRunWorker = (payload.runWorker || !isTest) && !payload.skipWorker;
  if (shouldRunWorker) {
    processJobInBackground(userId, job._id, validatedParams).catch((err) => {
      logger.error(`[GoogleFlowAutomation] Async runner unhandled error for job ${job._id}: ${err.message}`);
    });
  }

  return job;
}

/**
 * Background worker executing the Python Playwright automation runner.
 *
 * @param {string} userId
 * @param {string} jobId
 * @param {object} params
 */
async function processJobInBackground(userId, jobId, params) {
  const job = await ImageJob.findOne({ _id: jobId, userId });
  if (!job) return;

  const profileDir = getUserProfileDir(userId);
  const tempDownloadDir = path.join(os.tmpdir(), 'unipilot_downloads', jobId.toString());

  // Check if student already has a configured or previously reused Google Flow project
  const session = await GoogleFlowSession.findOne({ userId });
  const activeProjectId = session?.activeProjectId || null;

  const pythonCmd = resolvePythonCmd();
  const runnerArgs = [
    RUNNER_SCRIPT_PATH,
    '--profile-dir', profileDir,
    '--output-dir', tempDownloadDir,
    '--prompt', params.prompt,
    '--model', params.model,
    '--aspect-ratio', params.aspectRatio,
    '--count', String(params.imageCount),
    '--timeout', '180',
    '--headless', 'true',
  ];

  if (activeProjectId) {
    runnerArgs.push('--project-id', activeProjectId);
  }

  logger.info(`[GoogleFlowAutomation] Spawning Python runner for job ${jobId} (headless: true, project: ${activeProjectId || 'auto-select'})`);

  const child = spawn(pythonCmd, runnerArgs, {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  activeProcesses.set(jobId.toString(), child);

  const rl = readline.createInterface({ input: child.stdout });
  let eventQueue = Promise.resolve();

  rl.on('line', (line) => {
    eventQueue = eventQueue.then(async () => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('UNIPILOT_EVENT:')) return;

      try {
        const event = JSON.parse(trimmed.slice('UNIPILOT_EVENT:'.length));
        logger.info(`[GoogleFlowAutomation] Job ${jobId} event: ${event.event} (${event.status || ''})`);

        if (ImageJob.db?.readyState !== 1) {
          return;
        }

        const currentJob = await ImageJob.findById(jobId);
        if (!currentJob || currentJob.status === 'cancelled') return;

        // Never revert completed or terminal status
        if (currentJob.status === 'completed' || currentJob.status === 'failed') {
          return;
        }

        if (event.event === 'project_selected') {
          currentJob.status = event.status || 'opening_flow';
          // Persist the selected or reused project ID in the student's GoogleFlowSession
          if (event.projectId) {
            try {
              await GoogleFlowSession.findOneAndUpdate(
                { userId },
                {
                  activeProjectId: event.projectId,
                  activeProjectUrl: event.projectUrl || `https://flow.google.com/project/${event.projectId}`,
                  activeProjectName: event.projectName || '',
                },
                { new: true }
              );
              logger.info(`[GoogleFlowAutomation] Persisted active project ID ${event.projectId} for user ${userId}`);
            } catch (saveErr) {
              logger.warn(`[GoogleFlowAutomation] Failed to persist project ID: ${saveErr.message}`);
            }
          }

          currentJob.logs.push({
            timestamp: new Date(),
            status: event.status || 'opening_flow',
            message: event.message || `Reusing Google Flow project: ${event.projectName || event.projectId}`,
          });
          await currentJob.save();
        } else if (event.event === 'state_change') {
          currentJob.status = event.status;
          currentJob.logs.push({
            timestamp: new Date(),
            status: event.status,
            message: event.message || `Status updated to ${event.status}`,
          });
          await currentJob.save();
        } else if (event.event === 'completed') {
          // Process downloaded files
          const savedImages = [];
          if (Array.isArray(event.files)) {
            for (let i = 0; i < event.files.length; i++) {
              const f = event.files[i];
              try {
                const saved = await processDownloadedImageFile(userId, f.path, { jobId });
                assertNotPlaceholder(saved.filename);
                savedImages.push({
                  imageId: `img_${jobId}_${i + 1}`,
                  filename: saved.filename,
                  localPath: saved.localPath,
                  url: `/api/v1/image-jobs/${jobId}/image/${i}`,
                  fileSize: saved.fileSize,
                  mimeType: saved.mimeType,
                  downloadedAt: new Date(),
                });
              } catch (dlErr) {
                logger.warn(`[GoogleFlowAutomation] Error processing file ${f.path}: ${dlErr.message}`);
              }
            }
          }

          if (savedImages.length === 0) {
            currentJob.status = 'failed';
            currentJob.error = 'No valid images could be verified from the generation process.';
            currentJob.errorCode = 'VERIFICATION_FAILED';
          } else {
            currentJob.status = 'completed';
            currentJob.images = savedImages;
            currentJob.imageUrl = savedImages[0].url;
            currentJob.imageFormat = savedImages[0].mimeType.includes('webp')
              ? 'webp'
              : (savedImages[0].mimeType.includes('jpeg') ? 'jpeg' : 'png');
            currentJob.logs.push({
              timestamp: new Date(),
              status: 'completed',
              message: `Successfully generated and saved ${savedImages.length} image(s).`,
            });
          }
          await currentJob.save();
        } else if (event.event === 'failed') {
          currentJob.status = 'failed';
          currentJob.error = event.error || 'Google Flow generation failed.';
          currentJob.errorCode = event.code || 'GENERATION_ERROR';
          currentJob.logs.push({
            timestamp: new Date(),
            status: 'failed',
            message: currentJob.error,
          });
          await currentJob.save();
        }
      } catch (parseErr) {
        logger.warn(`[GoogleFlowAutomation] JSON event parse error: ${parseErr.message}`);
      }
    }).catch((err) => {
      logger.error(`[GoogleFlowAutomation] Event queue processing error: ${err.message}`);
    });
  });

  child.stderr.on('data', (data) => {
    logger.debug(`[GoogleFlowRunner-stderr] ${data.toString().trim()}`);
  });

  child.on('close', async (code) => {
    activeProcesses.delete(jobId.toString());
    await eventQueue.catch(() => {});
    const finalJob = await ImageJob.findById(jobId);
    if (!finalJob) return;

    if (
      code !== 0 &&
      finalJob.status !== 'completed' &&
      finalJob.status !== 'cancelled' &&
      finalJob.status !== 'failed'
    ) {
      finalJob.status = 'failed';
      finalJob.error = `Runner process exited abnormally with code ${code}.`;
      finalJob.errorCode = 'PROCESS_CRASH';
      finalJob.logs.push({
        timestamp: new Date(),
        status: 'failed',
        message: finalJob.error,
      });
      await finalJob.save();
    }
  });

  child.on('error', async (err) => {
    activeProcesses.delete(jobId.toString());
    const failedJob = await ImageJob.findById(jobId);
    if (failedJob && failedJob.status !== 'completed') {
      failedJob.status = 'failed';
      failedJob.error = `Process spawn failed: ${err.message}`;
      failedJob.errorCode = 'SPAWN_FAILED';
      await failedJob.save();
    }
  });
}

/**
 * Retrieves the status and details of an image job.
 * Strictly verifies ownership.
 *
 * @param {string} userId - Authenticated student ID
 * @param {string} jobId - Target ImageJob ID
 * @returns {Promise<object>}
 */
export async function getImageJobStatus(userId, jobId) {
  if (!userId || !jobId) {
    throw AppError.badRequest('User ID and Job ID are required.');
  }

  const job = await ImageJob.findOne({ _id: jobId, userId });
  if (!job) {
    throw AppError.notFound('Image job not found or access denied.');
  }

  return job;
}

/**
 * Lists recent image generation jobs for an authenticated student.
 *
 * @param {string} userId
 * @param {object} [options={}] - { limit, skip }
 * @returns {Promise<Array<object>>}
 */
export async function listImageJobs(userId, options = {}) {
  if (!userId) {
    throw AppError.unauthorized('Authentication required.');
  }

  const limit = Math.min(parseInt(options.limit, 10) || 20, 50);
  const skip = parseInt(options.skip, 10) || 0;

  const jobs = await ImageJob.find({ userId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  return jobs;
}

/**
 * Cancels a running or pending image generation job.
 *
 * @param {string} userId
 * @param {string} jobId
 */
export async function cancelImageJob(userId, jobId) {
  const job = await ImageJob.findOne({ _id: jobId, userId });
  if (!job) {
    throw AppError.notFound('Image job not found or access denied.');
  }

  if (job.status === 'completed') {
    throw AppError.badRequest('Cannot cancel a completed image job.');
  }

  // Terminate runner child process if active
  const child = activeProcesses.get(jobId.toString());
  if (child) {
    try {
      child.kill('SIGTERM');
    } catch {}
    activeProcesses.delete(jobId.toString());
  }

  job.status = 'cancelled';
  job.logs.push({
    timestamp: new Date(),
    status: 'cancelled',
    message: 'Generation job was cancelled by student.',
  });
  await job.save();

  return { message: 'Image job cancelled successfully.', status: 'cancelled' };
}

/**
 * Retrieves a verified image file for an authenticated job.
 * Strictly validates user ownership before serving.
 *
 * @param {string} userId
 * @param {string} jobId
 * @param {number} [imageIndex=0]
 * @returns {Promise<{ localPath: string, mimeType: string, filename: string }>}
 */
export async function getJobImageFile(userId, jobId, imageIndex = 0) {
  const job = await ImageJob.findOne({ _id: jobId, userId });
  if (!job) {
    throw AppError.notFound('Image job not found or access denied.');
  }

  if (job.status !== 'completed' || !job.images || job.images.length === 0) {
    throw AppError.notFound('No completed images found for this job.');
  }

  const idx = Math.max(0, Math.min(parseInt(imageIndex, 10) || 0, job.images.length - 1));
  const imageMeta = job.images[idx];

  return {
    localPath: imageMeta.localPath,
    mimeType: imageMeta.mimeType,
    filename: imageMeta.filename,
  };
}

/**
 * Terminates all running automation runner processes.
 */
export function terminateAllProcesses() {
  for (const [jobId, child] of activeProcesses.entries()) {
    try {
      child.kill('SIGTERM');
    } catch {}
  }
  activeProcesses.clear();
}

export default {
  createImageJob,
  getImageJobStatus,
  listImageJobs,
  cancelImageJob,
  getJobImageFile,
  terminateAllProcesses,
};
