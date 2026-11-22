import conversationService from '../services/conversation.service.js';
import { sendSuccess } from '../utils/response.js';

export async function createConversation(req, res, next) {
  try {
    const conversation = await conversationService.createConversation(req.user._id, req.body);
    sendSuccess(res, {
      statusCode: 201,
      data: conversation,
      message: 'Conversation created successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getUserConversations(req, res, next) {
  try {
    const conversations = await conversationService.getUserConversations(req.user._id);
    sendSuccess(res, {
      statusCode: 200,
      data: conversations,
      message: 'User conversations retrieved successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getConversationById(req, res, next) {
  try {
    const conversation = await conversationService.getConversationById(req.user._id, req.params.id);
    sendSuccess(res, {
      statusCode: 200,
      data: conversation,
      message: 'Conversation details retrieved successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function renameConversation(req, res, next) {
  try {
    const conversation = await conversationService.renameConversation(
      req.user._id,
      req.params.id,
      req.body.title
    );
    sendSuccess(res, {
      statusCode: 200,
      data: conversation,
      message: 'Conversation renamed successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteConversation(req, res, next) {
  try {
    const result = await conversationService.deleteConversation(req.user._id, req.params.id);
    sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: 'Conversation deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function clearMessages(req, res, next) {
  try {
    const conversation = await conversationService.clearConversationMessages(req.user._id, req.params.id);
    sendSuccess(res, {
      statusCode: 200,
      data: conversation,
      message: 'Conversation messages cleared successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const result = await conversationService.sendMessage(
      req.user._id,
      req.params.id,
      req.body.message
    );
    sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: 'Message processed successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function updateFeedback(req, res, next) {
  try {
    const result = await conversationService.updateMessageFeedback(
      req.user._id,
      req.params.id,
      req.params.messageId,
      req.body.feedback
    );
    sendSuccess(res, {
      statusCode: 200,
      data: result,
      message: 'Message feedback updated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export default {
  createConversation,
  getUserConversations,
  getConversationById,
  renameConversation,
  deleteConversation,
  clearMessages,
  sendMessage,
  updateFeedback,
};

