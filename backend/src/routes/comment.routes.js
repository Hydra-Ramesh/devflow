import { Router } from 'express';
import { createComment, updateComment, deleteComment, voteComment } from '../controllers/comment.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/', requireAuth, createComment);
router.put('/:id', requireAuth, updateComment);
router.delete('/:id', requireAuth, deleteComment);
router.post('/:id/vote', requireAuth, voteComment);

export default router;
