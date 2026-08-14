import { Router } from 'express';
import { suggestAnswer, reviewCode, reviewArticle, getAiSessions, getAiSessionById, sendAiMessage, deleteAiSession, deleteAiMessage, modifyContent } from '../controllers/ai.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// We require authentication to use AI features to prevent abuse
router.post('/suggest', requireAuth, suggestAnswer);
router.post('/review', requireAuth, reviewCode);
router.post('/review-article', requireAuth, reviewArticle);
router.post('/modify-content', requireAuth, modifyContent);

// AI Chat Routes
router.get('/chat', requireAuth, getAiSessions);
router.get('/chat/:id', requireAuth, getAiSessionById);
router.post('/chat', requireAuth, sendAiMessage);
router.delete('/chat/:sessionId', requireAuth, deleteAiSession);
router.delete('/chat/:sessionId/messages/:messageId', requireAuth, deleteAiMessage);

export default router;
