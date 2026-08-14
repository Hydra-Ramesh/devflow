import express from 'express';
import { createBugReport, getBugReports, resolveBugReport } from '../controllers/bug.controller.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.post('/', requireAuth, createBugReport);
router.get('/', requireAuth, requireAdmin, getBugReports);
router.put('/:id', requireAuth, requireAdmin, resolveBugReport);

export default router;
