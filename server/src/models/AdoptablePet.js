import mongoose from 'mongoose';

export const ADOPTION_LISTING_TYPES = ['adoption', 'foster', 'both'];
export const ADOPTION_PET_STATUSES = ['available', 'pending', 'adopted', 'fostered', 'withdrawn'];
export const ENERGY_LEVELS = ['low', 'medium', 'high'];

const adoptablePetSchema = new mongoose.Schema(
  {
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Pet name is required'],
      trim: true,
      maxlength: 60,
    },
    species: {
      type: String,
      required: [true, 'Species is required'],
      trim: true,
      lowercase: true,
      enum: ['dog', 'cat', 'bird', 'rabbit', 'fish', 'turtle', 'hamster', 'other'],
    },
    breed: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Mixed Breed',
    },
    age: {
      type: String,
      required: [true, 'Age is required'],
      trim: true,
      maxlength: 40,
    },
    size: {
      type: String,
      enum: ['small', 'medium', 'large'],
      default: 'medium',
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'unknown'],
      default: 'unknown',
    },
    city: {
      type: String,
      trim: true,
      maxlength: 60,
      default: 'Islamabad',
    },
    photos: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => !Array.isArray(arr) || arr.length <= 5,
        message: 'Maximum 5 photos allowed',
      },
    },
    vaccinationStatus: {
      type: String,
      enum: ['up_to_date', 'partial', 'due_soon', 'not_applicable', 'unknown'],
      default: 'up_to_date',
    },
    healthStatus: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Healthy & vet-checked',
    },
    personalityTraits: {
      type: [String],
      default: [],
    },
    energyLevel: {
      type: String,
      enum: ENERGY_LEVELS,
      default: 'medium',
    },
    goodWithChildren: {
      type: Boolean,
      default: true,
    },
    goodWithPets: {
      type: Boolean,
      default: true,
    },
    specialNeeds: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    // Set when an owner lists one of their own pets (My Pets).
    sourcePet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
      default: null,
    },
    adoptionFee: {
      type: Number,
      min: 0,
      default: 0,
    },
    estimatedMonthlyCost: {
      type: Number,
      min: 0,
      default: 4000,
    },
    dailyCareHoursNeeded: {
      type: Number,
      min: 0.5,
      default: 2,
    },
    rescueStory: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    listingType: {
      type: String,
      enum: ADOPTION_LISTING_TYPES,
      default: 'both',
    },
    status: {
      type: String,
      enum: ADOPTION_PET_STATUSES,
      default: 'available',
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

adoptablePetSchema.index({ status: 1, species: 1, city: 1, createdAt: -1 });
adoptablePetSchema.index({ postedBy: 1 });

const AdoptablePet = mongoose.model('AdoptablePet', adoptablePetSchema);

export default AdoptablePet;

