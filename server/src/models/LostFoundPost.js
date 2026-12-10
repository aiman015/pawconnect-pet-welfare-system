import mongoose from 'mongoose';

export const LOST_FOUND_TYPES = ['lost', 'found'];
export const LOST_FOUND_SIZES = ['small', 'medium', 'large'];
export const LOST_FOUND_STATUSES = ['active', 'matched', 'reunited', 'closed'];

const lostFoundPostSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: {
        values: LOST_FOUND_TYPES,
        message: 'Post type must be lost or found',
      },
      required: [true, 'Post type is required'],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    photos: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => !Array.isArray(arr) || arr.length <= 5,
        message: 'Maximum 5 photos allowed',
      },
    },
    petName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    species: {
      type: String,
      required: [true, 'Species is required'],
      trim: true,
      lowercase: true,
    },
    breed: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    color: {
      type: String,
      required: [true, 'Color description is required'],
      trim: true,
      maxlength: 80,
    },
    size: {
      type: String,
      enum: LOST_FOUND_SIZES,
      default: 'medium',
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'unknown'],
      default: 'unknown',
    },
    lastSeenOrFoundLocation: {
      address: {
        type: String,
        required: [true, 'Location address is required'],
        trim: true,
        maxlength: 250,
      },
      city: {
        type: String,
        required: [true, 'City is required'],
        trim: true,
        maxlength: 60,
      },
      area: {
        type: String,
        trim: true,
        maxlength: 80,
        default: '',
      },
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        default: [73.0479, 33.6844],
      },
    },
    dateTime: {
      type: Date,
      default: Date.now,
    },
    collarTagInfo: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    microchipInfo: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    specialMarks: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    condition: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1200,
      default: '',
    },
    contact: {
      name: { type: String, trim: true, maxlength: 80, default: '' },
      phone: { type: String, trim: true, maxlength: 30, default: '' },
      email: { type: String, trim: true, maxlength: 120, default: '' },
    },
    status: {
      type: String,
      enum: LOST_FOUND_STATUSES,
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
  }
);

lostFoundPostSchema.index({ lastSeenOrFoundLocation: '2dsphere' });
lostFoundPostSchema.index({ type: 1, species: 1, status: 1, createdAt: -1 });
lostFoundPostSchema.index({ 'lastSeenOrFoundLocation.city': 1 });
lostFoundPostSchema.index({ user: 1 });

const LostFoundPost = mongoose.model('LostFoundPost', lostFoundPostSchema);

export default LostFoundPost;

