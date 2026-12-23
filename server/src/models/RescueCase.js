import mongoose from 'mongoose';

export const RESCUE_CONDITIONS = [
  'healthy-stray',
  'injured',
  'sick',
  'abandoned',
  'lost-looking-pet',
  'mother-with-babies',
  'trapped-or-in-danger',
  'requires-urgent-rescue',
];

export const RESCUE_URGENCIES = ['low', 'medium', 'high', 'critical'];

export const RESCUE_STATUSES = [
  'reported',
  'rescuer-assigned',
  'transported',
  'at-vet-clinic',
  'recovering',
  'ready-for-adoption',
  'resolved',
];

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: RESCUE_STATUSES, required: true },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedByName: { type: String, trim: true, default: '' },
    at: { type: Date, default: Date.now },
    photo: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const updateEntrySchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, maxlength: 800 },
    photo: { type: String, trim: true, default: '' },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, trim: true, default: 'Community Member' },
    authorRole: { type: String, trim: true, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const rescueCaseSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      // Empty when a visitor reports without an account.
      required: false,
    },
    animalType: {
      type: String,
      required: [true, 'Animal type is required'],
      trim: true,
      lowercase: true,
      maxlength: 40,
    },
    estimatedAge: {
      type: String,
      trim: true,
      maxlength: 50,
      default: 'Unknown',
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'unknown'],
      default: 'unknown',
    },
    photos: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => !Array.isArray(arr) || arr.length <= 5,
        message: 'Maximum 5 photos are allowed per rescue case',
      },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: [true, 'Location coordinates are required'],
      },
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
    },
    description: {
      type: String,
      required: [true, 'Case description is required'],
      trim: true,
      maxlength: 1500,
    },
    condition: {
      type: String,
      enum: {
        values: RESCUE_CONDITIONS,
        message: 'Invalid animal condition selected',
      },
      required: [true, 'Animal condition is required'],
    },
    urgency: {
      type: String,
      enum: {
        values: RESCUE_URGENCIES,
        message: 'Invalid urgency level',
      },
      default: 'medium',
    },
    dateTime: {
      type: Date,
      default: Date.now,
    },
    reporterContact: {
      name: { type: String, trim: true, maxlength: 80, default: '' },
      phone: { type: String, trim: true, maxlength: 25, default: '' },
      email: { type: String, trim: true, maxlength: 120, default: '' },
    },
    status: {
      type: String,
      enum: {
        values: RESCUE_STATUSES,
        message: 'Invalid rescue status',
      },
      default: 'reported',
    },
    assignedRescuer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    assignedClinic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    updates: {
      type: [updateEntrySchema],
      default: [],
    },
    donation: {
      target: { type: Number, default: 0, min: 0 },
      collected: { type: Number, default: 0, min: 0 },
      treatmentRequired: { type: String, trim: true, default: '' },
      donors: [
        {
          user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
          name: { type: String, trim: true },
          amount: { type: Number, min: 0 },
          date: { type: Date, default: Date.now },
        },
      ],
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

rescueCaseSchema.index({ location: '2dsphere' });
rescueCaseSchema.index({ status: 1, urgency: 1, createdAt: -1 });
rescueCaseSchema.index({ 'location.city': 1 });
rescueCaseSchema.index({ reporter: 1 });
rescueCaseSchema.index({ assignedRescuer: 1 });

rescueCaseSchema.virtual('pinColor').get(function computePinColor() {
  if (this.status === 'resolved') return 'green';
  if (
    this.condition === 'injured' ||
    this.condition === 'requires-urgent-rescue' ||
    this.urgency === 'critical'
  ) {
    return 'red';
  }
  if (this.condition === 'lost-looking-pet') return 'blue';
  return 'orange';
});

const RescueCase = mongoose.model('RescueCase', rescueCaseSchema);

export default RescueCase;

