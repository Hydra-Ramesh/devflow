import notificationRepository from '../repositories/notification.repository.js';
import { notificationQueue } from '../workers/notification.worker.js';

class NotificationService {
  async createNotification({ recipientId, actorId, type, entityId }) {
    if (recipientId === actorId) return null; // Don't notify yourself

    await notificationQueue.add('create-notification', {
      recipientId,
      actorId,
      type,
      entityId
    });

    return { success: true, status: 'queued' };
  }

  async getNotifications(userId) {
    const notifications = await notificationRepository.getNotifications(userId);
    const unreadCount = await notificationRepository.getUnreadCount(userId);
    
    return { notifications, unreadCount };
  }

  async markAsRead(id, userId) {
    await notificationRepository.markAsRead(id, userId);
  }

  async markAllAsRead(userId) {
    await notificationRepository.markAllAsRead(userId);
  }
}

export default new NotificationService();
