import { Queue, Worker } from 'bullmq';
import Message from '../models/Message.js';
import { getIO } from '../config/socket.js';
import { prisma } from '../config/prisma.js';

const connection = {
  url: process.env.REDIS_URL,
};

export const messageQueue = new Queue('message-queue', { connection });

export const messageWorker = new Worker('message-queue', async (job) => {
  const { senderId, conversationId, content, mediaUrl } = job.data;
  
  console.log(`Processing message job: conversation ${conversationId}`);
  
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      user1: { select: { id: true, fullName: true, avatarUrl: true } },
      user2: { select: { id: true, fullName: true, avatarUrl: true } }
    }
  });

  if (!conversation) {
    throw new Error('Conversation not found');
  }

  const newMessage = new Message({
    conversationId,
    senderId,
    content,
    mediaUrl,
    status: 'SENT'
  });

  await newMessage.save();

  const messageObj = newMessage.toObject();
  messageObj.id = messageObj._id.toString();

  const sender = conversation.user1.id === senderId ? conversation.user1 : conversation.user2;
  messageObj.sender = sender;

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { lastMessage: content || (mediaUrl ? 'Sent a photo' : ''), updatedAt: new Date() }
  });

  // Emit to conversation room
  getIO().to(`conversation_${conversationId}`).emit('new_message', messageObj);

  // Emit chat notification to the receiver specifically
  const receiverId = conversation.user1Id === senderId ? conversation.user2Id : conversation.user1Id;
  getIO().to(`user_${receiverId}`).emit('chat_notification', messageObj);

  return messageObj;
}, { connection });

messageWorker.on('completed', (job) => {
  console.log(`Message job ${job.id} has completed!`);
});

messageWorker.on('failed', (job, err) => {
  console.error(`Message job ${job.id} has failed with ${err.message}`);
});
