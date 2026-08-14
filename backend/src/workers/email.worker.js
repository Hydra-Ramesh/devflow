import { Queue, Worker } from 'bullmq';
import { sendWelcomeEmail, sendAnswerNotificationEmail, sendAchievementEmail, sendPasswordResetEmail, sendNewLoginEmail } from '../services/email.service.js';

// Setup connection using existing REDIS_URL from Upstash
const connection = {
  url: process.env.REDIS_URL,
};

export const emailQueue = new Queue('email-queue', { connection });

export const emailWorker = new Worker('email-queue', async (job) => {
  const { type, payload } = job.data;
  
  console.log(`Processing email job: ${type} for ${payload.to || payload.email}`);
  
  switch (type) {
    case 'welcome':
      await sendWelcomeEmail(payload.email, payload.name);
      break;
    case 'answer-notification':
      await sendAnswerNotificationEmail(payload.email, payload.name, payload.questionTitle, payload.link);
      break;
    case 'achievement':
      await sendAchievementEmail(payload.email, payload.name, payload.reputation);
      break;
    case 'password-reset':
      await sendPasswordResetEmail(payload.email, payload.resetLink);
      break;
    case 'new-login':
      await sendNewLoginEmail(
        payload.email, 
        payload.name, 
        payload.device, 
        payload.os, 
        payload.browser, 
        payload.ip, 
        payload.time
      );
      break;
    default:
      console.warn(`Unknown email job type: ${type}`);
  }
}, { connection });

emailWorker.on('completed', (job) => {
  console.log(`Email job ${job.id} has completed!`);
});

emailWorker.on('failed', (job, err) => {
  console.error(`Email job ${job.id} has failed with ${err.message}`);
});
