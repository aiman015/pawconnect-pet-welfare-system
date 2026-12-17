import mongoose from 'mongoose';

export const VOLUNTEER_ACTIVITY_TYPES = [
  'foster-care',
  'transport-to-clinic',
  'feeding-strays',
  'adoption-drive',
  'pet-photography',
  'social-media-awareness',
  'shelter-cleaning',
  'fundraising',
  'finding-homes',
];

export const VOLUNTEER_OPPORTUNITY_STATUSES = [
  'open',
  'filled',
  'completed',
  'cancelled',
];

const volunteerOpportunitySchema = new mongoose.Schema(
  {
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Opportunity title is required'],
      trim: true,
      maxlength: 120,
    },
    type: {
      type: String,
      enum: VOLUNTEER_ACTIVITY_TYPES,
      required: [true, 'Activity type is required'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 1000,
    },
    location: {
      city: { type: String, required: true, trim: true, maxlength: 60 },
      area: { type: String, trim: true, maxlength: 80, default: '' },
      address: { type: String, trim: true, maxlength: 200, default: '' },
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    estimatedHours: {
      type: Number,
      min: 0.5,
      max: 48,
      default: 3,
    },
    requiredVolunteers: {
      type: Number,
      required: true,
      min: [1, 'At least 1 volunteer required'],
      max: 100,
      default: 3,
    },
    volunteers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    completedVolunteers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: VOLUNTEER_OPPORTUNITY_STATUSES,
      default: 'open',
    },
    urgency: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
  },
  {
    timestamps: true,
  }
);

volunteerOpportunitySchema.index({ status: 1, type: 1, date: 1 });
volunteerOpportunitySchema.index({ 'location.city': 1 });
volunteerOpportunitySchema.index({ postedBy: 1 });

const VolunteerOpportunity = mongoose.model(
  'VolunteerOpportunity',
  volunteerOpportunitySchema
);

export default VolunteerOpportunity;

