import express from 'express';
import * as recommendationController from '../controllers/recommendation.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/similar/:articleId', recommendationController.getSimilarArticles);
router.get('/foryou', requireAuth, recommendationController.getForYouFeed);
router.get('/feed', requireAuth, recommendationController.getMixedFeed);
router.get('/learning-path/:articleId', recommendationController.generateLearningPath);

export default router;
