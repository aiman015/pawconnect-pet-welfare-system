import mongoose from 'mongoose';

export const CAMPAIGN_CATEGORIES = [
  'food',
  'vaccination',
  'medicine',
  'surgery',
  'shelter',
  'emergency-rescue',
  'monthly-sponsorship',
  'supplies',
];

export const CAMPAIGN_STATUSES = ['active', 'completed', 'closed'];

const campaignSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    linkedRescueCase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RescueCase',
    },
    title: {
      type: String,
      required: [true, 'Campaign title is required'],
      trim: true,
      maxlength: 120,
    },
    petName: {
      type: String,
      required: [true, 'Pet name is required'],
      trim: true,
      maxlength: 60,
    },
    photo: {
      type: String,
      trim: true,
      default: '',
    },
    story: {
      type: String,
      required: [true, 'Rescue story is required'],
      trim: true,
      maxlength: 2000,
    },
    treatmentRequired: {
      type: String,
      required: [true, 'Treatment or supply need is required'],
      trim: true,
      maxlength: 300,
    },
    category: {
      type: String,
      enum: CAMPAIGN_CATEGORIES,
      required: [true, 'Donation category is required'],
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [100, 'Target amount must be at least 100'],
    },
    collectedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    donorCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    deadline: {
      type: Date,
    },
    status: {
      type: String,
      enum: CAMPAIGN_STATUSES,
      default: 'active',
    },
    isApproved: {
      type: Boolean,
      default: true,
    },
    moderationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved',
    },
    moderationReason: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

campaignSchema.index({ status: 1, category: 1, createdAt: -1 });
campaignSchema.index({ createdBy: 1 });
campaignSchema.index({ linkedRescueCase: 1 });

campaignSchema.virtual('remainingAmount').get(function getRemaining() {
  return Math.max(0, (this.targetAmount || 0) - (this.collectedAmount || 0));
});

campaignSchema.virtual('progressPercent').get(function getProgress() {
  if (!this.targetAmount) return 0;
  return Math.min(
    100,
    Math.round(((this.collectedAmount || 0) / this.targetAmount) * 100)
  );
});

const Campaign = mongoose.model('Campaign', campaignSchema);

export default Campaign;

