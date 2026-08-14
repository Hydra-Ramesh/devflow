import { Router } from 'express';
import { createAnswer, acceptAnswer, getAnswersForQuestion } from '../controllers/answer.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/question/:questionId', getAnswersForQuestion);
router.post('/', requireAuth, createAnswer);
router.post('/:id/accept', requireAuth, acceptAnswer);

export default router;
