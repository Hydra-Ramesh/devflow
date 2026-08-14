import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import http from 'http';
import { connectMongoDB } from './src/config/mongodb.js';
import { redis } from './src/config/redis.js';
import { initializeSocket } from './src/config/socket.js';
import v1Routes from './src/routes/v1/index.js';
import passport from './src/config/passport.js';
import './src/workers/email.worker.js';
import './src/workers/embedding.worker.js';
import './src/workers/message.worker.js';
import './src/workers/notification.worker.js';
import './src/workers/ai.worker.js';
import './src/workers/reputation.worker.js';
import './src/workers/article.worker.js';
import './src/workers/company-blog.worker.js';
import './src/workers/mentor.worker.js';
import { errorConverter, errorHandler } from './src/middlewares/error.middleware.js';
import fs from 'fs';

// Connect to databases
connectMongoDB();

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
initializeSocket(server);

const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(passport.initialize());

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Routes
app.use('/api/v1', v1Routes);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Basic Route
app.get('/', (req, res) => {
  res.json({ message: 'DevFlow API is running' });
});

// Silence Chrome DevTools warning
app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  res.status(204).end();
});

// Cleanup orphaned local uploads (older than 24h) every hour
setInterval(() => {
  const uploadsDir = path.join(__dirname, 'uploads');
  if (fs.existsSync(uploadsDir)) {
    const files = fs.readdirSync(uploadsDir);
    const now = Date.now();
    files.forEach(file => {
      const filePath = path.join(uploadsDir, file);
      const stats = fs.statSync(filePath);
      // If older than 24 hours
      if (now - stats.mtimeMs > 24 * 60 * 60 * 1000) {
        fs.unlinkSync(filePath);
        console.log(`Cleaned up orphaned local upload: ${file}`);
      }
    });
  }
}, 60 * 60 * 1000);

// Error Handling
app.use(errorConverter);
app.use(errorHandler);

// Start Server
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
