import express from 'express';
import * as articleController from '../controllers/article.controller.js';
import { requireAuth, requireAdmin, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/', optionalAuth, articleController.getPublishedArticles);
router.get('/company', optionalAuth, articleController.getCompanyArticles);

// Protected routes (require auth)
router.get('/my-votes', requireAuth, articleController.getMyVotes);
router.post('/', requireAuth, articleController.createArticle);
router.put('/:id', requireAuth, articleController.updateArticle);
router.get('/:id', requireAuth, articleController.getArticleById);
router.post('/:id/vote', requireAuth, articleController.voteOnArticle);

// Admin routes
router.get('/admin/all', requireAuth, requireAdmin, articleController.getAllArticles);
router.get('/admin/pending', requireAuth, requireAdmin, articleController.getPendingArticles);
router.put('/admin/:id/status', requireAuth, requireAdmin, articleController.updateArticleStatus);
router.delete('/admin/:id', requireAuth, requireAdmin, articleController.deleteArticle);
router.get('/admin/stats', requireAuth, requireAdmin, articleController.getAdminStats);

export default router;
