import { Router } from 'express';
import multer from 'multer';
import { getUserProfile, toggleBookmark, getUserBookmarks, updateProfile, getLeaderboard, getUsers, getMatchmaking } from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/', getUsers);
router.get('/bookmarks', requireAuth, getUserBookmarks);
router.put('/profile', requireAuth, upload.single('avatar'), updateProfile);
router.get('/leaderboard', getLeaderboard);
router.get('/matchmaking', requireAuth, getMatchmaking);
router.get('/:id', getUserProfile);
router.post('/bookmark', requireAuth, toggleBookmark);

export default router;
