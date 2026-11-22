import { Router } from 'express';
import conversationController from '../controllers/conversation.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// All conversation routes require authentication
router.use(authenticate);

// Conversation CRUD
router.post('/', conversationController.createConversation);
router.get('/', conversationController.getUserConversations);
router.get('/:id', conversationController.getConversationById);
router.patch('/:id/rename', conversationController.renameConversation);
router.delete('/:id', conversationController.deleteConversation);
router.delete('/:id/messages', conversationController.clearMessages);

// Messaging & Feedback
router.post('/:id/messages', conversationController.sendMessage);
router.patch('/:id/messages/:messageId/feedback', conversationController.updateFeedback);

export default router;

