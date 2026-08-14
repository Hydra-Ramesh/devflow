import { Queue, Worker } from 'bullmq';
import embeddingService from '../services/embedding.service.js';

// Setup connection using existing REDIS_URL from Upstash
const connection = {
  url: process.env.REDIS_URL,
};

export const embeddingQueue = new Queue('embedding-queue', { connection });

export const embeddingWorker = new Worker('embedding-queue', async (job) => {
  const { type, payload } = job.data;
  
  console.log(`Processing embedding job: ${type} for entity ${payload.id || payload._id}`);
  
  switch (type) {
    case 'index-question':
      await embeddingService.indexQuestion(payload);
      break;
    case 'index-article':
      await embeddingService.indexArticle(payload);
      break;
    case 'index-answer':
      await embeddingService.indexAnswer(payload);
      break;
    case 'index-comment':
      await embeddingService.indexComment(payload);
      break;
    case 'index-user':
      await embeddingService.indexUser(payload);
      break;
    default:
      console.warn(`Unknown embedding job type: ${type}`);
  }
}, { connection });

embeddingWorker.on('completed', (job) => {
  console.log(`Embedding job ${job.id} has completed!`);
});

embeddingWorker.on('failed', (job, err) => {
  console.error(`Embedding job ${job.id} has failed with ${err.message}`);
});
