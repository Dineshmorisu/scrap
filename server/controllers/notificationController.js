import Notification from '../models/Notification.js';
import { getPagination, formatPaginatedResponse } from '../utils/pagination.js';

// @desc    Get notifications for logged-in user
// @route   GET /api/notifications
// @access  Private
export const getMyNotifications = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 15);
    const filter = { recipient: req.user._id };

    const [items, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: req.user._id, isRead: false })
    ]);

    res.json({
      success: true,
      message: 'Notifications retrieved successfully',
      data: {
        ...formatPaginatedResponse(items, total, page, limit),
        unreadCount
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark a single notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      res.status(404);
      throw new Error('Notification not found');
    }

    if (!notification.recipient.equals(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to modify this notification');
    }

    notification.isRead = true;
    await notification.save();

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: notification
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications for current user as read
// @route   PATCH /api/notifications/read-all
// @access  Private
export const markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });

    res.json({
      success: true,
      message: 'All notifications marked as read',
      data: { updated: true }
    });
  } catch (error) {
    next(error);
  }
};
