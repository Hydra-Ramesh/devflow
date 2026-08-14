import express from 'express';
import { getTechRadar, addTechItem } from '../controllers/tech-radar.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getTechRadar);
router.post('/', authenticate, addTechItem);

export default router;
