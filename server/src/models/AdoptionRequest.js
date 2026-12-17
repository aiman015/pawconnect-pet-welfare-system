import mongoose from 'mongoose';

export const ADOPTION_REQUEST_TYPES = ['adopt', 'foster'];
export const ADOPTION_REQUEST_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'withdrawn',
];

const adoptionRequestSchema = new mongoose.Schema(
  {
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AdoptablePet',
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ADOPTION_REQUEST_TYPES,
      required: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    preferences: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    compatibilityScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 75,
    },
    compatibilityReasons: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ADOPTION_REQUEST_STATUSES,
      default: 'pending',
    },
    reviewerNote: {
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

adoptionRequestSchema.index({ pet: 1, applicant: 1 });
adoptionRequestSchema.index({ applicant: 1, createdAt: -1 });

const AdoptionRequest = mongoose.model('AdoptionRequest', adoptionRequestSchema);

export default AdoptionRequest;

