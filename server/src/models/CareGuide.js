import mongoose from 'mongoose';

const topicSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    tips: { type: [String], default: [] },
    ageSpecific: {
      young: { type: String, default: '' },
      adult: { type: String, default: '' },
      senior: { type: String, default: '' },
    },
  },
  { _id: false }
);

const careGuideSchema = new mongoose.Schema(
  {
    species: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      enum: ['dog', 'cat', 'rabbit', 'bird', 'fish', 'hamster', 'turtle'],
    },
    title: { type: String, required: true, trim: true },
    tagline: { type: String, required: true, trim: true },
    lifespan: { type: String, default: '' },
    difficulty: {
      type: String,
      enum: ['Beginner Friendly', 'Moderate Care', 'Dedicated Care'],
      default: 'Moderate Care',
    },
    overview: { type: String, required: true },
    ageProfiles: {
      young: { label: String, focus: String },
      adult: { label: String, focus: String },
      senior: { label: String, focus: String },
    },
    topics: {
      type: [topicSchema],
      default: [],
    },
    firstTimeOwnerChecklist: {
      type: [String],
      default: [],
    },
    emergencyPreparednessChecklist: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const CareGuide = mongoose.model('CareGuide', careGuideSchema);

export default CareGuide;
