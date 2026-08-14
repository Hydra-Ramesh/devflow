import { Router } from 'express';
import { createQuestion, getQuestions, getQuestionById, searchQuestions, updateQuestion, deleteQuestion } from '../controllers/question.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/search', searchQuestions);
router.get('/', getQuestions);
router.get('/:id', getQuestionById);
router.post('/', requireAuth, createQuestion);
router.put('/:id', requireAuth, updateQuestion);
router.delete('/:id', requireAuth, deleteQuestion);

export default router;
