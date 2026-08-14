import { getIO } from '../config/socket.js';
import { prisma } from '../config/prisma.js';
import Message from '../models/Message.js';
import ApiError from '../utils/ApiError.js';
import { messageQueue } from '../workers/message.worker.js';
import { notificationQueue } from '../workers/notification.worker.js';

export const getConversations = async (userId) => {
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [
        { user1Id: userId },
        { user2Id: userId }
      ]
    },
    include: {
      user1: { select: { id: true, fullName: true, avatarUrl: true, designation: true } },
      user2: { select: { id: true, fullName: true, avatarUrl: true, designation: true } }
    },
    orderBy: { updatedAt: 'desc' }
  });

  const conversationIds = conversations.map(c => c.id);
  const unreadCounts = await Message.aggregate([
    { $match: { conversationId: { $in: conversationIds }, senderId: { $ne: userId }, status: { $ne: 'READ' } } },
    { $group: { _id: '$conversationId', count: { $sum: 1 } } }
  ]);
  const unreadMap = unreadCounts.reduce((acc, curr) => {
    acc[curr._id] = curr.count;
    return acc;
  }, {});

  const enrichedConversations = conversations.map(conv => {
    return {
      ...conv,
      unreadCount: unreadMap[conv.id] || 0
    };
  });

  return enrichedConversations;
};

export const startConversation = async (senderId, receiverId) => {
  const existing = await prisma.conversation.findFirst({
    where: {
      OR: [
        { user1Id: senderId, user2Id: receiverId },
        { user1Id: receiverId, user2Id: senderId }
      ]
    },
    include: {
      user1: { select: { id: true, fullName: true, avatarUrl: true, designation: true } },
      user2: { select: { id: true, fullName: true, avatarUrl: true, designation: true } }
    }
  });

  if (existing) return existing;

  const conversation = await prisma.conversation.create({
    data: {
      user1Id: senderId,
      user2Id: receiverId,
      status: 'PENDING'
    },
    include: {
      user1: { select: { id: true, fullName: true, avatarUrl: true, designation: true } },
      user2: { select: { id: true, fullName: true, avatarUrl: true, designation: true } }
    }
  });

  getIO().to(`user_${receiverId}`).emit('new_message_request', conversation);

  try {
    await notificationQueue.add('message-request-notification', {
      recipientId: receiverId,
      actorId: senderId,
      type: 'MESSAGE_REQUEST',
      entityId: conversation.id
    });
  } catch (err) {
    console.error('Failed to enqueue notification for message request', err);
  }

  return conversation;
};

export const updateConversationStatus = async (userId, conversationId, newStatus) => {
  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  
  if (!conversation) throw new Error('Conversation not found');
  if (conversation.user1Id !== userId && conversation.user2Id !== userId) throw new Error('Unauthorized');
  
  if (newStatus === 'ACCEPTED' && conversation.status === 'PENDING' && conversation.user2Id !== userId) {
    throw new ApiError(403, 'Only the receiver can accept the message request');
  }

  if (newStatus === 'ACCEPTED' && conversation.status.startsWith('BLOCKED')) {
    const blockerId = conversation.status === 'BLOCKED_BY_USER1' ? conversation.user1Id : conversation.user2Id;
    if (blockerId !== userId) {
      throw new ApiError(403, 'You cannot unblock this conversation');
    }
  }

  const updated = await prisma.conversation.update({
    where: { id: conversationId },
    data: { status: newStatus },
    include: {
      user1: { select: { id: true, fullName: true, avatarUrl: true, designation: true } },
      user2: { select: { id: true, fullName: true, avatarUrl: true, designation: true } }
    }
  });

  getIO().to(`user_${conversation.user1Id}`).emit('conversation_updated', updated);
  getIO().to(`user_${conversation.user2Id}`).emit('conversation_updated', updated);

  return updated;
};

export const getMessages = async (userId, conversationId, skip = 0, take = 50) => {
  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  
  if (!conversation || (conversation.user1Id !== userId && conversation.user2Id !== userId)) {
    throw new Error('Unauthorized or not found');
  }

  const messages = await Message.find({ conversationId })
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(take)
    .lean();

  const authorIds = [...new Set(messages.map(m => m.senderId))];
  const authors = await prisma.user.findMany({
    where: { id: { in: authorIds } },
    select: { id: true, fullName: true, avatarUrl: true }
  });
  
  const authorMap = authors.reduce((acc, user) => {
    acc[user.id] = user;
    return acc;
  }, {});

  return messages.map(m => ({
    ...m,
    id: m._id.toString(),
    sender: authorMap[m.senderId] || null
  }));
};

export const sendMessage = async (senderId, conversationId, content, mediaUrl = null) => {
  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  
  if (!conversation || (conversation.user1Id !== senderId && conversation.user2Id !== senderId)) {
    throw new Error('Unauthorized or not found');
  }

  if (conversation.status === 'BLOCKED_BY_USER1' || conversation.status === 'BLOCKED_BY_USER2') {
    throw new ApiError(403, 'Cannot send messages to a blocked conversation');
  }
  if (conversation.status === 'PENDING' && conversation.user2Id === senderId) {
    throw new ApiError(403, 'Message request must be accepted first before you can reply');
  }

  await messageQueue.add('send-message', {
    conversationId,
    senderId,
    content,
    mediaUrl
  });

  return { success: true, status: 'queued' };
};

export const updateMessageStatus = async (userId, conversationId, messageId, status) => {
  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  
  if (!conversation || (conversation.user1Id !== userId && conversation.user2Id !== userId)) {
    throw new Error('Unauthorized or not found');
  }

  const message = await Message.findById(messageId);
  if (!message || message.conversationId !== conversationId) {
    throw new Error('Message not found');
  }

  // Only the receiver can mark a message as DELIVERED or READ
  if (message.senderId === userId) {
    return message;
  }

  message.status = status;
  await message.save();

  getIO().to(`conversation_${conversationId}`).emit('message_status_update', {
    messageId,
    status
  });

  return message;
};

export const deleteConversation = async (userId, conversationId) => {
  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  
  if (!conversation || (conversation.user1Id !== userId && conversation.user2Id !== userId)) {
    throw new Error('Unauthorized or not found');
  }

  await Message.deleteMany({ conversationId });
  
  await prisma.conversation.delete({
    where: { id: conversationId }
  });

  return { success: true };
};

export const deleteMessage = async (userId, conversationId, messageId, deleteType = 'ME') => {
  const message = await Message.findById(messageId);
  
  if (!message || message.conversationId !== conversationId) {
    throw new Error('Message not found');
  }

  if (deleteType === 'EVERYONE') {
    if (message.senderId !== userId) {
      throw new Error('Unauthorized to delete this message for everyone');
    }
    message.isDeletedForEveryone = true;
    message.content = '';
    message.mediaUrl = null;
    await message.save();
    
    getIO().to(`conversation_${conversationId}`).emit('message_deleted_everyone', messageId);
  } else {
    // Delete for me
    if (!message.deletedBy.includes(userId)) {
      message.deletedBy.push(userId);
      await message.save();
    }
  }

  return { success: true };
};

export const clearChatHistory = async (userId, conversationId) => {
  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  
  if (!conversation || (conversation.user1Id !== userId && conversation.user2Id !== userId)) {
    throw new Error('Unauthorized or not found');
  }

  await Message.deleteMany({ conversationId });

  const updatedConv = await prisma.conversation.update({
    where: { id: conversationId },
    data: { lastMessage: null, updatedAt: new Date() },
    include: {
      user1: { select: { id: true, fullName: true, avatarUrl: true, designation: true } },
      user2: { select: { id: true, fullName: true, avatarUrl: true, designation: true } }
    }
  });

  getIO().to(`conversation_${conversationId}`).emit('chat_cleared');

  return { success: true };
};
