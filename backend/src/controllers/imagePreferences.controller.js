import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import User from '../models/user.model.js';
import Conversation from '../models/conversation.model.js';
import { createChatModel } from '../ai/llm/llmFactory.js';
import { enhanceImagePrompt } from '../services/image/promptEnhancer.service.js';
import googleFlowAutomationService from '../services/image/googleFlowAutomation.service.js';
import browserAutomationService from '../services/image/browserAutomation.service.js';
import * as googleFlowAuthService from '../services/image/googleFlowAuth.service.js';
import { sendSuccess } from '../utils/response.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * GET /api/v1/images/instructions
 * Fetches the authenticated student's persistent imageInstructions & recent feedback history.
 */
export async function getImageInstructions(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select('imageInstructions imagePreferencesHistory');
    if (!user) {
      throw AppError.notFound('User not found.');
    }

    return sendSuccess(res, {
      statusCode: 200,
      data: {
        imageInstructions: user.imageInstructions || '',
        imagePreferencesHistory: user.imagePreferencesHistory || [],
      },
      message: 'Image instructions retrieved successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/images/instructions
 * Updates, overwrites, or clears the student's persistent imageInstructions.
 */
export async function updateImageInstructions(req, res, next) {
  try {
    const raw = typeof req.body?.imageInstructions === 'string' ? req.body.imageInstructions.trim() : '';
    if (raw.length > 1500) {
      throw AppError.validation('Image instructions must not exceed 1500 characters.', 'imageInstructions');
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { imageInstructions: raw },
      { new: true, runValidators: true }
    ).select('imageInstructions imagePreferencesHistory');

    if (!user) {
      throw AppError.notFound('User not found.');
    }

    return sendSuccess(res, {
      statusCode: 200,
      data: {
        imageInstructions: user.imageInstructions || '',
        imagePreferencesHistory: user.imagePreferencesHistory || [],
      },
      message: 'Image style instructions updated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Merges new negative feedback into existing imageInstructions using the user's active BYOK LLM,
 * with a clean deterministic fallback if no LLM is available.
 */
async function mergeImageInstructions(userId, existingInstructions, feedbackText) {
  const cleanFeedback = feedbackText.trim();
  if (!cleanFeedback) return existingInstructions || '';

  try {
    const model = await createChatModel(userId, { temperature: 0.2, timeoutMs: 15000 });
    const messages = [
      new SystemMessage(
        'You maintain a concise, bulleted list of a student\'s visual & image generation style preferences (max 1200 characters). Merge the new feedback into the existing preferences without losing prior valid rules, resolving any contradictions in favor of the latest feedback. Return ONLY the updated concise rules text, no preamble.'
      ),
      new HumanMessage(
        `Existing Image Instructions:\n${existingInstructions || '(None yet)'}\n\nNew Student Feedback:\n${cleanFeedback}`
      ),
    ];
    const response = await model.invoke(messages);
    const merged = (typeof response === 'string' ? response : response?.content || '').trim();
    if (merged) {
      return merged.slice(0, 1500);
    }
  } catch (err) {
    logger.warn(`[ImagePreferences] LLM merge fallback for user ${userId}: ${err.message}`);
  }

  // Deterministic fallback append
  const combined = existingInstructions
    ? `${existingInstructions.trim()}\n- ${cleanFeedback}`
    : `- ${cleanFeedback}`;
  return combined.slice(0, 1500);
}

/**
 * POST /api/v1/images/feedback
 * Records satisfaction feedback, learns persistent style instructions on negative feedback,
 * updates conversation message metadata, and optionally regenerates an improved image job.
 */
export async function submitImageFeedback(req, res, next) {
  try {
    const userId = req.user._id;
    const {
      jobId,
      messageId,
      conversationId,
      satisfied,
      feedbackText = '',
      polishedPrompt = '',
      aspectRatio = '16:9',
      regenerate = false,
    } = req.body || {};

    if (typeof satisfied !== 'boolean') {
      throw AppError.validation('satisfied (boolean) is required.', 'satisfied');
    }

    const user = await User.findById(userId);
    if (!user) {
      throw AppError.notFound('User not found.');
    }

    const cleanFeedback = typeof feedbackText === 'string' ? feedbackText.trim() : '';

    // Keep last 10 feedback notes
    const nextHistory = [
      ...(user.imagePreferencesHistory || []),
      {
        feedbackText: cleanFeedback || (satisfied ? 'Satisfied with generated image' : 'Needs improvement'),
        satisfied,
        createdAt: new Date(),
      },
    ].slice(-10);

    user.imagePreferencesHistory = nextHistory;

    if (!satisfied && cleanFeedback) {
      user.imageInstructions = await mergeImageInstructions(userId, user.imageInstructions || '', cleanFeedback);
    }

    await user.save();

    // Update message metadata feedbackState if conversationId + messageId provided
    if (conversationId && messageId) {
      const conv = await Conversation.findOne({ _id: conversationId, userId });
      if (conv) {
        const msg = conv.messages.id(messageId);
        if (msg) {
          msg.metadata = {
            ...(msg.metadata || {}),
            feedbackState: satisfied ? 'satisfied' : 'needs_changes',
            lastFeedbackText: cleanFeedback || null,
          };
          conv.markModified('messages');
          await conv.save();
        }
      }
    }

    // Optional one-click regeneration using updated instructions + feedback
    let regeneratedJob = null;
    if (regenerate && !satisfied) {
      const basePrompt = polishedPrompt || cleanFeedback || 'Academic illustration';
      const enhanced = await enhanceImagePrompt(
        cleanFeedback ? `${basePrompt}. Apply these improvements: ${cleanFeedback}` : basePrompt,
        '',
        userId,
        { imageInstructions: user.imageInstructions }
      );

      const gfStatus = await googleFlowAuthService.getSessionStatus(userId).catch(() => null);
      const isGfConnected = Boolean(gfStatus && gfStatus.connected);

      if (isGfConnected) {
        regeneratedJob = await googleFlowAutomationService.createImageJob(userId, {
          prompt: enhanced.enhancedPrompt,
          model: 'Nano Banana Pro',
          aspectRatio: aspectRatio || enhanced.aspectRatio || '16:9',
          imageCount: 1,
        });
      } else {
        regeneratedJob = await browserAutomationService.createImageJob(userId, {
          prompt: enhanced.enhancedPrompt,
          aspectRatio: aspectRatio || enhanced.aspectRatio || '16:9',
        });
      }
    }

    return sendSuccess(res, {
      statusCode: 200,
      data: {
        jobId: jobId || null,
        satisfied,
        imageInstructions: user.imageInstructions || '',
        imagePreferencesHistory: user.imagePreferencesHistory || [],
        regeneratedJob,
      },
      message: satisfied
        ? 'Positive feedback recorded. Style preference reinforced.'
        : 'Feedback learned and saved to your Image Instructions.',
    });
  } catch (err) {
    next(err);
  }
}

export default {
  getImageInstructions,
  updateImageInstructions,
  submitImageFeedback,
};
