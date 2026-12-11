import mongoose from 'mongoose';
import CareTask from '../models/CareTask.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';
import {
  combineDueDateTime,
  syncOverdueTasksForOwner,
  formatTime12h,
} from '../utils/careTaskHelpers.js';

/**
 * Generates deduplicated care notifications for overdue tasks and upcoming tasks due within 24 hours.
 */
const syncCareNotificationsForUser = async (userId) => {
  await syncOverdueTasksForOwner(userId);

  const now = new Date();
  const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const activeTasks = await CareTask.find({
    owner: userId,
    reminderEnabled: true,
    status: { $in: ['overdue', 'pending'] },
  })
    .populate('pet', 'name')
    .sort({ dueDate: 1 });

  for (const task of activeTasks) {
    const dueDt = combineDueDateTime(task.dueDate, task.time);
    const petName = task.pet?.name || 'your pet';

    if (task.status === 'overdue') {
      const exists = await Notification.findOne({
        user: userId,
        relatedId: task._id,
        type: 'care_overdue',
      });
      if (!exists) {
        await Notification.create({
          user: userId,
          type: 'care_overdue',
          severity: 'overdue',
          title: `Overdue Care Task: ${petName}`,
          message: `"${task.title}" was due at ${formatTime12h(task.time || '09:00')}.`,
          link: '/care-planner',
          relatedId: task._id,
        });
      }
    } else if (dueDt >= now && dueDt <= next24h) {
      const exists = await Notification.findOne({
        user: userId,
        relatedId: task._id,
        type: 'care_upcoming',
      });
      if (!exists) {
        await Notification.create({
          user: userId,
          type: 'care_upcoming',
          severity: 'upcoming',
          title: `Upcoming Reminder: ${petName}`,
          message: `"${task.title}" is scheduled for ${formatTime12h(task.time || '09:00')}.`,
          link: '/care-planner',
          relatedId: task._id,
        });
      }
    }
  }
};

export const getNotifications = asyncHandler(async (req, res) => {
  await syncCareNotificationsForUser(req.user._id);

  const filter = { user: req.user._id };
  if (req.query.unreadOnly === 'true') {
    filter.isRead = false;
  }
  const limitNum = Math.min(100, Math.max(10, Number(req.query.limit) || 50));

  const notifications = await Notification.find(filter)
    .sort({ isRead: 1, createdAt: -1 })
    .limit(limitNum);

  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });

  return apiSuccess(
    res,
    { notifications, unreadCount },
    'Notifications fetched successfully.'
  );
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid notification identifier.');
  }

  const notification = await Notification.findById(id);
  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  if (notification.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to update this notification.');
  }

  notification.isRead = true;
  await notification.save();

  return apiSuccess(
    res,
    { notification },
    'Notification marked as read.'
  );
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  return apiSuccess(res, null, 'All notifications marked as read.');
});

