import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { emitToUser } from './socket.js';

/**
 * Persists an in-app notification in MongoDB and pushes it via Socket.IO in real time.
 */
export const createAndEmitNotification = async ({
  recipient,
  title,
  message,
  type = 'system',
  relatedId = null,
  relatedModel = ''
}) => {
  try {
    const notification = await Notification.create({
      recipient,
      title,
      message,
      type,
      relatedId,
      relatedModel
    });

    emitToUser(recipient, 'notification:new', notification);
    return notification;
  } catch (error) {
    // Non-fatal: notifications should never break core workflow transitions
    console.error('Notification helper error:', error.message);
    return null;
  }
};

/**
 * Broadcasts an administrative notification to all active admins.
 */
export const notifyAdmins = async ({ title, message, type = 'system', relatedId = null, relatedModel = '' }) => {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createAndEmitNotification({
          recipient: admin._id,
          title,
          message,
          type,
          relatedId,
          relatedModel
        })
      )
    );
  } catch (error) {
    console.error('Notify admins error:', error.message);
  }
};
