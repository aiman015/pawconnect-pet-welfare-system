import mongoose from 'mongoose';

export const FLAG_TARGET_TYPES = [
  'rescue',
  'lostfound',
  'adoption',
  'campaign',
  'clinic',
];

export const FLAG_REASONS = [
  'spam',
  'misleading',
  'inappropriate',
  'duplicate',
  'harassment',
  'unsafe',
  'other',
];

export const FLAG_STATUSES = ['pending', 'dismissed', 'content_removed'];

const contentFlagSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    targetType: {
      type: String,
      enum: FLAG_TARGET_TYPES,
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    targetTitle: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    reason: {
      type: String,
      enum: FLAG_REASONS,
      required: true,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: FLAG_STATUSES,
      default: 'pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewNote: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

contentFlagSchema.index({ status: 1, createdAt: -1 });
contentFlagSchema.index({ targetType: 1, targetId: 1 });
contentFlagSchema.index({ reporter: 1, targetId: 1 });

const ContentFlag = mongoose.model('ContentFlag', contentFlagSchema);

export default ContentFlag;

