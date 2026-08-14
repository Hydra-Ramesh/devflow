import { Router } from 'express';
import authRoutes from '../auth.routes.js';
import questionRoutes from '../question.routes.js';
import answerRoutes from '../answer.routes.js';
import voteRoutes from '../vote.routes.js';
import aiRoutes from '../ai.routes.js';
import userRoutes from '../user.routes.js';
import commentRoutes from '../comment.routes.js';
import notificationRoutes from '../notification.routes.js';
import chatRoutes from '../chat.routes.js';
import articleRoutes from '../article.routes.js';
import uploadRoutes from '../upload.routes.js';
import bugRoutes from '../bug.routes.js';
import tagRoutes from '../tag.routes.js';
import recommendationRoutes from '../recommendation.routes.js';
import techRadarRoutes from '../tech-radar.routes.js';
import talentRoutes from '../talent.routes.js';

const router = Router();

const defaultRoutes = [
  { path: '/auth', route: authRoutes },
  { path: '/questions', route: questionRoutes },
  { path: '/answers', route: answerRoutes },
  { path: '/votes', route: voteRoutes },
  { path: '/ai', route: aiRoutes },
  { path: '/users', route: userRoutes },
  { path: '/comments', route: commentRoutes },
  { path: '/notifications', route: notificationRoutes },
  { path: '/conversations', route: chatRoutes },
  { path: '/articles', route: articleRoutes },
  { path: '/upload', route: uploadRoutes },
  { path: '/bugs', route: bugRoutes },
  { path: '/tags', route: tagRoutes },
  { path: '/recommendations', route: recommendationRoutes },
  { path: '/tech-radar', route: techRadarRoutes },
  { path: '/talent', route: talentRoutes },
];

defaultRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
