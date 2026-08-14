import { Server } from 'socket.io';

let io;

// Track online users: userId -> Set of socketIds
const onlineUsers = new Map();

export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5174', // Adjust port if needed
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Allow clients to join specific question rooms
    socket.on('join_question', (questionId) => {
      const room = `question_${questionId}`;
      socket.join(room);
      console.log(`Socket ${socket.id} joined room ${room}`);
      
      const count = io.sockets.adapter.rooms.get(room)?.size || 0;
      io.to(room).emit('live_viewers_count', count);
    });

    // Allow clients to join their own user room for private notifications
    socket.on('join_user', (userId) => {
      const room = `user_${userId}`;
      socket.join(room);
      socket.userId = userId;

      // Track online presence
      if (!onlineUsers.has(userId)) {
        onlineUsers.set(userId, new Set());
      }
      onlineUsers.get(userId).add(socket.id);

      // Broadcast to all clients that this user is online
      io.emit('user_online', userId);
      console.log(`Socket ${socket.id} joined room ${room} (online users: ${onlineUsers.size})`);
    });

    // Send the full list of online user IDs to the requesting client
    socket.on('get_online_users', () => {
      socket.emit('online_users_list', Array.from(onlineUsers.keys()));
    });

    socket.on('leave_question', (questionId) => {
      const room = `question_${questionId}`;
      socket.leave(room);
      console.log(`Socket ${socket.id} left room ${room}`);
      
      const count = io.sockets.adapter.rooms.get(room)?.size || 0;
      io.to(room).emit('live_viewers_count', count);
    });

    // Chat typing indicators
    socket.on('typing_start', ({ conversationId, userId }) => {
      socket.to(`conversation_${conversationId}`).emit('typing_start', { conversationId, userId });
    });

    socket.on('typing_stop', ({ conversationId, userId }) => {
      socket.to(`conversation_${conversationId}`).emit('typing_stop', { conversationId, userId });
    });

    // Join a conversation room for real-time messages
    socket.on('join_conversation', (conversationId) => {
      socket.join(`conversation_${conversationId}`);
    });
    
    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conversation_${conversationId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);

      // Clean up online presence
      const userId = socket.userId;
      if (userId && onlineUsers.has(userId)) {
        onlineUsers.get(userId).delete(socket.id);
        if (onlineUsers.get(userId).size === 0) {
          onlineUsers.delete(userId);
          // User has no more active sockets — they're offline
          io.emit('user_offline', userId);
        }
      }
    });
    
    socket.on('disconnecting', () => {
      // Broadcast updated count to all rooms this socket is leaving
      socket.rooms.forEach(room => {
        if (room.startsWith('question_')) {
          // The socket is still in the room at this point, so we subtract 1
          const count = (io.sockets.adapter.rooms.get(room)?.size || 1) - 1;
          socket.to(room).emit('live_viewers_count', count);
        }
      });
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO is not initialized!');
  }
  return io;
};

/**
 * Helper to emit an event to a specific question room.
 * @param {string} questionId 
 * @param {string} event 
 * @param {any} data 
 */
export const emitToQuestionRoom = (questionId, event, data) => {
  if (io) {
    io.to(`question_${questionId}`).emit(event, data);
  }
};

export const emitToUserRoom = (userId, event, data) => {
  if (io) {
    io.to(`user_${userId}`).emit(event, data);
  }
};
