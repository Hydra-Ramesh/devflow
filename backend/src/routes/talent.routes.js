import express from 'express';
import { getTalent, updateTalentStatus } from '../controllers/talent.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getTalent);
router.put('/profile', authenticate, updateTalentStatus);

export default router;
