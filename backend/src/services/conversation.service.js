import Conversation from '../models/conversation.model.js';
import LearningSession from '../models/learningSession.model.js';
import GeneratedContent from '../models/generatedContent.model.js';
import Subject from '../models/subject.model.js';
import Material from '../models/material.model.js';
import ImageJob from '../models/imageJob.model.js';
import { createChatModel } from '../ai/llm/llmFactory.js';
import { HumanMessage, SystemMessage, AIMessage } from '@langchain/core/messages';
import { ACADEMIC_SYSTEM_PROMPT, CONVERSATION_SYSTEM_PROMPT } from '../ai/prompts/promptTemplates.js';
import { detectImageIntent } from './image/imageIntent.service.js';
import { enhanceImagePrompt } from './image/promptEnhancer.service.js';
import googleFlowAutomationService from './image/googleFlowAutomation.service.js';
import browserAutomationService from './image/browserAutomation.service.js';
import * as googleFlowAuthService from './image/googleFlowAuth.service.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';

/**
 * User Interaction - Academic Conversation Service
 *
 * Implements ERROR_03 Part G
 * Coordinates persistent conversational threads, grounded context retrieval,
 * BYOK LLM execution, citation attribution, and feedback tracking.
 */

/**
 * Normalizes raw LLM output for conversational chat.
 * If the model wrapped its response in a JSON object (e.g. {"message": "...", "availableCommands": [...]})
 * or inside a markdown code block, this extracts the clean student-facing text and retains metadata.
 */
export function normalizeAssistantContent(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return { text: '', metadata: null };
  }

  const trimmed = rawText.trim();
  let parsed = null;

  // Check for bare JSON object or ```json {...} ```
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('```') && trimmed.endsWith('```'))
  ) {
    let jsonStr = trimmed;
    if (trimmed.startsWith('```')) {
      const match = trimmed.match(/^```(?:json)?\s*(\{[\s\S]*?\})\s*```$/i);
      if (match) {
        jsonStr = match[1];
      }
    }
    try {
      parsed = JSON.parse(jsonStr);
    } catch (_) {}
  }

  if (parsed && typeof parsed === 'object') {
    const candidateText =
      parsed.message ||
      parsed.response ||
      parsed.answer ||
      parsed.text ||
      parsed.content ||
      parsed.explanation ||
      parsed.reply ||
      parsed.output ||
      parsed.result;

    if (typeof candidateText === 'string' && candidateText.trim()) {
      const metadata = { ...parsed };
      delete metadata.message;
      delete metadata.response;
      delete metadata.answer;
      delete metadata.text;
      delete metadata.content;
      delete metadata.explanation;
      delete metadata.reply;
      delete metadata.output;
      delete metadata.result;

      return {
        text: candidateText.trim(),
        metadata: Object.keys(metadata).length > 0 ? metadata : null,
      };
    }
  }

  return { text: rawText, metadata: null };
}

/**
 * Creates a new conversation thread for a student.
 */
export async function createConversation(userId, payload = {}) {
  if (!userId) {
    throw AppError.badRequest('User ID is required.');
  }

  const { title, contextType = 'general', contextId = null, contextTitle = 'General Academic' } = payload;

  const conversation = await Conversation.create({
    userId,
    title: (title || 'New Academic Conversation').trim(),
    contextType,
    contextId,
    contextTitle,
    messages: [],
  });

  return conversation;
}

/**
 * Retrieves all conversations for the authenticated student.
 */
export async function getUserConversations(userId) {
  if (!userId) return [];
  return Conversation.find({ userId }).sort({ updatedAt: -1 }).select('title contextType contextTitle updatedAt createdAt');
}

/**
 * Retrieves a full conversation by ID ensuring tenant isolation.
 */
export async function getConversationById(userId, conversationId) {
  if (!userId || !conversationId) {
    throw AppError.badRequest('User ID and Conversation ID are required.');
  }

  const conversation = await Conversation.findOne({ _id: conversationId, userId });
  if (!conversation) {
    throw AppError.notFound('Conversation not found or access denied.');
  }

  return conversation;
}

/**
 * Renames an existing conversation.
 */
export async function renameConversation(userId, conversationId, newTitle) {
  if (!newTitle || !newTitle.trim()) {
    throw AppError.badRequest('New title is required.');
  }

  const conversation = await Conversation.findOneAndUpdate(
    { _id: conversationId, userId },
    { title: newTitle.trim() },
    { new: true }
  );

  if (!conversation) {
    throw AppError.notFound('Conversation not found or access denied.');
  }

  return conversation;
}

/**
 * Deletes a conversation permanently.
 */
export async function deleteConversation(userId, conversationId) {
  const result = await Conversation.findOneAndDelete({ _id: conversationId, userId });
  if (!result) {
    throw AppError.notFound('Conversation not found or access denied.');
  }
  return { message: 'Conversation deleted successfully.' };
}

/**
 * Clears all messages from a conversation.
 */
export async function clearConversationMessages(userId, conversationId) {
  const conversation = await Conversation.findOne({ _id: conversationId, userId });
  if (!conversation) {
    throw AppError.notFound('Conversation not found or access denied.');
  }

  conversation.messages = [];
  await conversation.save();

  return conversation;
}

/**
 * Sends a message in a conversation, retrieves grounded academic context,
 * invokes the student's BYOK model, and appends the response.
 */
export async function sendMessage(userId, conversationId, messageText, options = {}) {
  if (!userId || !conversationId || !messageText || !messageText.trim()) {
    throw AppError.badRequest('Message content is required.');
  }

  const conversation = await Conversation.findOne({ _id: conversationId, userId });
  if (!conversation) {
    throw AppError.notFound('Conversation not found or access denied.');
  }

  const query = messageText.trim();

  // Add student's message to conversation
  const userMessage = {
    role: 'user',
    content: query,
    citations: [],
    createdAt: new Date(),
  };
  conversation.messages.push(userMessage);

  // Retrieve grounded context if bound to a learning session or subject
  let sourceContext = '';
  const citations = [];

  if (conversation.contextType === 'session' && conversation.contextId) {
    const session = await LearningSession.findOne({ _id: conversation.contextId, userId });
    if (session) {
      const notes = await GeneratedContent.findOne({ userId, sessionId: session._id, contentType: 'notes' });
      const summary = await GeneratedContent.findOne({ userId, sessionId: session._id, contentType: 'summary' });

      if (notes?.data?.summary) {
        sourceContext += `\n[Session: ${session.title} - Smart Notes Summary]\n${notes.data.summary}\n`;
      }
      if (summary?.data) {
        sourceContext += `\n[Session: ${session.title} - Overview]\n${typeof summary.data === 'string' ? summary.data : JSON.stringify(summary.data)}\n`;
      }
      if (session.materials?.length > 0) {
        session.materials.forEach((m) => {
          citations.push({
            filename: m.originalFilename || `${m.fileType}_material`,
            pageOrSlide: m.metadata?.pageCount ? `1-${m.metadata.pageCount}` : 'Full material',
            snippet: session.title,
          });
        });
      }
    }
  } else if (conversation.contextType === 'subject' && conversation.contextId) {
    const subject = await Subject.findOne({ _id: conversation.contextId, userId });
    if (subject) {
      const materials = await Material.find({ userId, subjectId: subject._id, processingStatus: 'completed' }).limit(3);
      materials.forEach((m) => {
        if (m.extractedText) {
          sourceContext += `\n[Document: ${m.originalFilename}]\n${m.extractedText.slice(0, 1500)}\n`;
          citations.push({
            filename: m.originalFilename,
            pageOrSlide: m.metadata?.pageCount ? `Pages 1-${m.metadata.pageCount}` : 'Slide Material',
            snippet: m.extractedText.slice(0, 80),
          });
        }
      });
    }
  }

  // Detect student intent using Intelligent Image Intent Service (Phase 2 Task 2)
  const intentResult = await detectImageIntent(query, conversation.messages, userId, options);
  logger.info(`[ConversationService] Detected intent for message: ${intentResult.intent} (confidence: ${intentResult.confidence})`, {
    userId: userId.toString(),
    conversationId: conversationId.toString(),
    intent: intentResult.intent,
  });

  let assistantContent = '';
  let assistantMetadata = null;
  let imageJob = null;

  if (intentResult.intent === 'IMAGE_GENERATION') {
    const recentMessages = conversation.messages.slice(-7, -1);

    // 1. Two-stage context-aware prompt polishing (recent chat + saved imageInstructions)
    const enhanced = await enhanceImagePrompt(query, sourceContext, userId, {
      ...options,
      recentMessages,
    });

    // 2. Trigger real Image Studio pipeline when Google Flow is connected, else browserAutomation fallback
    const gfStatus = await googleFlowAuthService.getSessionStatus(userId).catch(() => null);
    const isGfConnected = Boolean(gfStatus && gfStatus.connected);

    if (isGfConnected && !options.injectedModel) {
      imageJob = await googleFlowAutomationService.createImageJob(userId, {
        prompt: enhanced.enhancedPrompt,
        model: 'Nano Banana Pro',
        aspectRatio: enhanced.aspectRatio || '16:9',
        imageCount: 1,
      });
    } else {
      imageJob = await browserAutomationService.createImageJob(userId, {
        prompt: enhanced.enhancedPrompt,
        aspectRatio: enhanced.aspectRatio || '16:9',
        provider: 'google_flow',
      });
    }

    assistantMetadata = {
      jobId: imageJob._id.toString(),
      rawPrompt: query,
      polishedPrompt: enhanced.enhancedPrompt,
      appliedInstructions: enhanced.appliedInstructions || '',
      aspectRatio: enhanced.aspectRatio || '16:9',
      status: imageJob.status,
      imageUrl: imageJob.imageUrl || imageJob.images?.[0]?.url || null,
      feedbackState: null,
    };

    assistantContent =
      `I have polished your visual request and started generating it in **Image Studio**:\n\n` +
      `**Subject:** ${intentResult.subject || query}`;

  } else if (intentResult.intent === 'IMAGE_EDITING_OR_FOLLOW_UP') {
    const recentMessages = conversation.messages.slice(-7, -1);
    const previousJobMsg = [...conversation.messages]
      .slice(0, -1)
      .reverse()
      .find((m) => m.imageJobId);

    let previousJob = null;
    if (previousJobMsg?.imageJobId) {
      previousJob = await ImageJob.findOne({ _id: previousJobMsg.imageJobId, userId });
    }

    if (previousJob) {
      const prevContext = `Previous visual subject: "${previousJob.metadata?.subject || previousJob.prompt}". Previous prompt: "${previousJob.prompt}".`;
      const enhanced = await enhanceImagePrompt(query, prevContext, userId, {
        ...options,
        recentMessages,
      });

      const gfStatus = await googleFlowAuthService.getSessionStatus(userId).catch(() => null);
      const isGfConnected = Boolean(gfStatus && gfStatus.connected);

      if (isGfConnected && !options.injectedModel) {
        imageJob = await googleFlowAutomationService.createImageJob(userId, {
          prompt: enhanced.enhancedPrompt,
          model: 'Nano Banana Pro',
          aspectRatio: enhanced.aspectRatio || '16:9',
          imageCount: 1,
        });
      } else {
        imageJob = await browserAutomationService.createImageJob(userId, {
          prompt: enhanced.enhancedPrompt,
          aspectRatio: enhanced.aspectRatio || '16:9',
          provider: 'google_flow',
        });
      }

      assistantMetadata = {
        jobId: imageJob._id.toString(),
        rawPrompt: query,
        polishedPrompt: enhanced.enhancedPrompt,
        appliedInstructions: enhanced.appliedInstructions || '',
        aspectRatio: enhanced.aspectRatio || '16:9',
        status: imageJob.status,
        imageUrl: imageJob.imageUrl || imageJob.images?.[0]?.url || null,
        feedbackState: null,
      };

      assistantContent =
        `I have updated your visual request and started regenerating it in **Image Studio**:\n\n` +
        `**Modification Focus:** ${intentResult.subject || query}`;
    } else {
      assistantContent =
        `You requested to modify or create a variation of an image, but there is no previous image generated in this conversation.\n\n` +
        `Could you please describe the complete visual or diagram you would like me to create from scratch?`;
    }

  } else {
    // NORMAL_CHAT: Real BYOK Chat Inference with natural markdown prose instructions
    let systemPrompt = CONVERSATION_SYSTEM_PROMPT;
    if (sourceContext) {
      systemPrompt += `\n\n=== GROUNDED ACADEMIC CONTEXT ===\n${sourceContext}\n\nGround your answers in the provided context above. Cite the source document when answering. If the context does not fully answer the question, clearly state this limitation and supplement with authoritative academic knowledge.`;
    }

    // Resolve student's BYOK model
    const model = options.injectedModel || (await createChatModel(userId, { temperature: 0.3 }));

    // Build conversational message history with correct AIMessage roles (Phase 2 Task 1 Fix)
    const historyMessages = [new SystemMessage(systemPrompt)];
    const recentHistory = conversation.messages.slice(-8, -1);
    recentHistory.forEach((m) => {
      if (m.role === 'user') {
        historyMessages.push(new HumanMessage(m.content));
      } else if (m.role === 'assistant') {
        historyMessages.push(new AIMessage(m.content)); // Correct LangChain role
      }
    });
    historyMessages.push(new HumanMessage(query));

    try {
      const response = await model.invoke(historyMessages);
      const rawOutput = typeof response === 'string' ? response : response?.content || '';
      const normalized = normalizeAssistantContent(rawOutput);
      assistantContent = normalized.text;
      assistantMetadata = normalized.metadata;
    } catch (err) {
      logger.error(`[ConversationService] BYOK inference error: ${err.message}`);
      throw err;
    }
  }

  // Add assistant message with clean content and preserved technical metadata
  const assistantMessage = {
    role: 'assistant',
    content: assistantContent,
    citations,
    imageJobId: imageJob?._id || null,
    metadata: assistantMetadata,
    createdAt: new Date(),
  };
  conversation.messages.push(assistantMessage);

  // Auto-generate title for first user query
  if (conversation.title === 'New Academic Conversation' && conversation.messages.length <= 2) {
    conversation.title = query.slice(0, 40) + (query.length > 40 ? '...' : '');
  }

  await conversation.save();
  const savedAssistantMessage = conversation.messages[conversation.messages.length - 1];

  return {
    conversationId: conversation._id,
    conversationTitle: conversation.title,
    message: savedAssistantMessage || assistantMessage,
    imageJob,
    intent: intentResult.intent,
  };
}

/**
 * Updates helpful / unhelpful feedback on a specific message.
 */
export async function updateMessageFeedback(userId, conversationId, messageId, feedback) {
  if (!['helpful', 'unhelpful', null].includes(feedback)) {
    throw AppError.badRequest('Feedback must be "helpful", "unhelpful", or null.');
  }

  const conversation = await Conversation.findOne({ _id: conversationId, userId });
  if (!conversation) {
    throw AppError.notFound('Conversation not found or access denied.');
  }

  const targetMsg = conversation.messages.id(messageId);
  if (!targetMsg) {
    throw AppError.notFound('Message not found.');
  }

  targetMsg.feedback = feedback;
  await conversation.save();

  return { messageId, feedback };
}

export default {
  createConversation,
  getUserConversations,
  getConversationById,
  renameConversation,
  deleteConversation,
  clearConversationMessages,
  sendMessage,
  updateMessageFeedback,
};

