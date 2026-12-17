import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'care_overdue',
  'care_upcoming',
  'rescue',
  'lost_found',
  'adoption',
  'donation',
  'volunteer',
  'report',
  'system',
];

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      default: 'system',
    },
    severity: {
      type: String,
      enum: ['done', 'upcoming', 'overdue', 'info'],
      default: 'info',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    link: {
      type: String,
      trim: true,
      default: '/care-planner',
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ user: 1, relatedId: 1, type: 1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;

