import { prisma } from '../config/prisma.js';

class NotificationRepository {
  async createNotification(data) {
    return await prisma.notification.create({
      data,
      include: {
        actor: {
          select: { fullName: true, avatarUrl: true }
        }
      }
    });
  }

  async getUnreadCount(userId) {
    return await prisma.notification.count({
      where: { recipientId: userId, isRead: false }
    });
  }

  async getNotifications(userId, limit = 20) {
    return await prisma.notification.findMany({
      where: { recipientId: userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        actor: {
          select: { fullName: true, avatarUrl: true }
        }
      }
    });
  }

  async markAsRead(id, userId) {
    return await prisma.notification.updateMany({
      where: { id, recipientId: userId },
      data: { isRead: true }
    });
  }

  async markAllAsRead(userId) {
    return await prisma.notification.updateMany({
      where: { recipientId: userId, isRead: false },
      data: { isRead: true }
    });
  }
}

export default new NotificationRepository();
