import { Router } from 'express';
import { toggleVote } from '../controllers/vote.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/', requireAuth, toggleVote);

export default router;
