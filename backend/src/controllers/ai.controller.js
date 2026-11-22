import { sendSuccess } from '../utils/response.js';
import * as llmService from '../services/llm.service.js';
import { createChatModel } from '../ai/llm/llmFactory.js';
import { executionTracker } from '../ai/graph/executionTracker.js';
import { generateEducationalImage, IMAGE_CAPABILITIES } from '../ai/image/imageService.js';
import { normalizeAIError } from '../ai/utils/aiErrorHandler.js';
import AppError from '../utils/AppError.js';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';

/**
 * GET /api/v1/ai/status
 * Returns current student's AI readiness, active BYOK model, and capability status
 */
export async function getAIStatus(req, res, next) {
  try {
    const userId = req.user._id;
    const activeConfig = await llmService.getActiveUserConfiguration(userId);

    const isReady = !!activeConfig;
    const provider = activeConfig?.providerId || activeConfig?.provider || null;
    const model = activeConfig?.selectedModel || activeConfig?.model || null;
    const imageSupported = provider ? Boolean(IMAGE_CAPABILITIES[provider]?.supported) : false;

    return sendSuccess(res, {
      statusCode: 200,
      data: {
        isReady,
        activeProvider: provider,
        activeModel: model,
        imageGenerationSupported: imageSupported,
        capabilities: {
          chat: isReady,
          structuredOutput: isReady,
          diagramFallback: true,
          directImageGeneration: imageSupported,
        },
      },
      message: isReady
        ? 'AI infrastructure is ready and configured with student BYOK key.'
        : 'BYOK configuration required before executing AI workflows.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/ai/test-inference
 * Diagnostic endpoint: tests LLM execution using student's BYOK provider
 */
export async function testInference(req, res, next) {
  try {
    const userId = req.user._id;
    const prompt = req.body?.prompt || 'Hello, confirm you are ready to assist with academic study planning in 1 brief sentence.';

    const model = await createChatModel(userId, { temperature: 0.2 });

    const messages = [
      new SystemMessage('You are UniPilot AI, an expert academic assistant for university students.'),
      new HumanMessage(prompt),
    ];

    const response = await model.invoke(messages);

    return sendSuccess(res, {
      statusCode: 200,
      data: {
        output: response.content,
        metadata: response.response_metadata || {},
      },
      message: 'BYOK AI inference completed successfully.',
    });
  } catch (err) {
    const normalized = normalizeAIError(err);
    next(normalized);
  }
}

/**
 * GET /api/v1/ai/executions
 * Returns all workflow executions tracked for the authenticated student
 */
export async function getUserExecutions(req, res, next) {
  try {
    const userId = req.user._id;
    const executions = executionTracker.getUserExecutions(userId);

    return sendSuccess(res, {
      statusCode: 200,
      data: { executions },
      message: 'Active executions retrieved successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/ai/executions/:sessionId
 * Returns status of a specific workflow execution, enforcing tenant isolation
 */
export async function getExecutionStatus(req, res, next) {
  try {
    const userId = req.user._id;
    const { sessionId } = req.params;

    if (!sessionId) {
      throw AppError.badRequest('Session ID is required.');
    }

    const execution = executionTracker.getExecutionStatus(sessionId, userId);
    if (!execution) {
      throw AppError.notFound(`Execution session "${sessionId}" not found or unauthorized.`);
    }

    return sendSuccess(res, {
      statusCode: 200,
      data: { execution },
      message: 'Execution status retrieved successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/ai/generate-visual
 * Generates an educational diagram or image using student's configuration
 */
export async function generateVisual(req, res, next) {
  try {
    const userId = req.user._id;
    const { prompt, concept, title, size, style } = req.body;

    if (!prompt && !concept && !title) {
      throw AppError.badRequest('Either prompt, concept, or title is required.');
    }

    const result = await generateEducationalImage(userId, {
      prompt,
      concept,
      title,
      size,
      style,
    });

    return sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: result.isDiagramFallback
        ? 'Educational diagram fallback generated.'
        : 'Educational visual generated successfully.',
    });
  } catch (err) {
    const normalized = normalizeAIError(err);
    next(normalized);
  }
}

