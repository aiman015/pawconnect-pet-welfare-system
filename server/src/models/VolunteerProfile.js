import mongoose from 'mongoose';

const availabilitySlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      required: true,
    },
    from: { type: String, default: '09:00' },
    to: { type: String, default: '17:00' },
  },
  { _id: false }
);

const contributionItemSchema = new mongoose.Schema(
  {
    opportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VolunteerOpportunity',
    },
    title: { type: String, trim: true, default: '' },
    type: { type: String, trim: true, default: '' },
    hours: { type: Number, min: 0, default: 2 },
    date: { type: Date, default: Date.now },
  },
  { _id: true }
);

const volunteerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    availability: {
      type: [availabilitySlotSchema],
      default: [],
    },
    location: {
      city: { type: String, trim: true, default: 'Islamabad' },
      area: { type: String, trim: true, default: '' },
    },
    skills: {
      type: [String],
      default: [],
    },
    preferredActivities: {
      type: [String],
      default: [],
    },
    contributionHistory: {
      type: [contributionItemSchema],
      default: [],
    },
    totalHours: {
      type: Number,
      default: 0,
      min: 0,
    },
    badges: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const VolunteerProfile = mongoose.model(
  'VolunteerProfile',
  volunteerProfileSchema
);

export default VolunteerProfile;

