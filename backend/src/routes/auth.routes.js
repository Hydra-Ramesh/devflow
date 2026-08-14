import express from 'express';
import { register, login, getMe, forgotPassword, resetPassword, getSessions, revokeSession, logout } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Session Routes
router.get('/sessions', authenticate, getSessions);
router.delete('/sessions/:sessionId', authenticate, revokeSession);
router.delete('/logout', authenticate, logout);

// OAuth Routes
import passport from 'passport';
import { createSession, generateToken } from '../services/auth.service.js';

const handleOAuthCallback = async (req, res) => {
  const ip = req.ip || req.connection.remoteAddress;
  const userAgent = req.headers['user-agent'];
  const sessionId = await createSession(req.user, ip, userAgent);
  const token = generateToken(req.user.id, sessionId);
  
  // Redirect to frontend with token
  res.redirect(`http://localhost:5174/auth/callback?token=${token}`);
};

// Google Auth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: 'http://localhost:5174/login' }),
  handleOAuthCallback
);

// GitHub Auth
router.get('/github', passport.authenticate('github', { scope: ['user:email'] }));
router.get(
  '/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: 'http://localhost:5174/login' }),
  handleOAuthCallback
);

export default router;
