import notificationService from '../services/notification.service.js';
import catchAsync from '../utils/catchAsync.js';

export const getNotifications = catchAsync(async (req, res) => {
  const data = await notificationService.getNotifications(req.user.id);
  res.status(200).json(data);
});

export const markAsRead = catchAsync(async (req, res) => {
  await notificationService.markAsRead(req.params.id, req.user.id);
  res.status(200).json({ message: 'Marked as read' });
});

export const markAllAsRead = catchAsync(async (req, res) => {
  await notificationService.markAllAsRead(req.user.id);
  res.status(200).json({ message: 'All marked as read' });
});
