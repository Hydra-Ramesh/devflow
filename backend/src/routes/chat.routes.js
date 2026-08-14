import express from 'express';
import * as chatController from '../controllers/chat.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', chatController.getConversations);
router.post('/', chatController.startConversation);

router.put('/:id/status', chatController.updateConversationStatus);
router.delete('/:id', chatController.deleteConversation);

router.get('/:id/messages', chatController.getMessages);
router.post('/:id/messages', chatController.sendMessage);
router.delete('/:id/messages', chatController.clearChatHistory);
router.delete('/:id/messages/:messageId', chatController.deleteMessage);
router.put('/:id/messages/:messageId/status', chatController.updateMessageStatus);

export default router;
