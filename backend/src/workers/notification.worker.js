import { Queue, Worker } from 'bullmq';
import notificationRepository from '../repositories/notification.repository.js';
import { getIO } from '../config/socket.js';

const connection = {
  url: process.env.REDIS_URL,
};

export const notificationQueue = new Queue('notification-queue', { connection });

export const notificationWorker = new Worker('notification-queue', async (job) => {
  const { recipientId, actorId, type, entityId } = job.data;
  
  if (recipientId === actorId) return null; // Don't notify yourself

  console.log(`Processing notification job: ${type} for user ${recipientId}`);

  const notification = await notificationRepository.createNotification({
    recipientId,
    actorId,
    type,
    entityId
  });

  // Broadcast to user's private room
  const io = getIO();
  if (io) {
    io.to(`user_${recipientId}`).emit('new_notification', notification);
  }

  return notification;
}, { connection });

notificationWorker.on('completed', (job) => {
  console.log(`Notification job ${job.id} has completed!`);
});

notificationWorker.on('failed', (job, err) => {
  console.error(`Notification job ${job.id} has failed with ${err.message}`);
});
