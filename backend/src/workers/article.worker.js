import { Queue, Worker } from 'bullmq';
import { redis } from '../config/redis.js';
import Article from '../models/Article.js';

const connection = { url: process.env.REDIS_URL };

export const articleQueue = new Queue('article-queue', { connection });

const articleWorker = new Worker(
  'article-queue',
  async (job) => {
    const { action, payload } = job.data;

    try {
      if (action === 'increment-view') {
        const { articleId } = payload;
        await Article.findByIdAndUpdate(articleId, { $inc: { viewCount: 1 } }).lean();
        if (redis) {
          await redis.del(`article:${articleId}`);
        }
      }
    } catch (error) {
      console.error('Article Worker failed:', error);
    }
  },
  { connection }
);

articleWorker.on('failed', (job, err) => {
  console.error(`Article job ${job?.id} failed with error ${err.message}`);
});

console.log('Article Worker started');
