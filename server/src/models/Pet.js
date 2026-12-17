import mongoose from 'mongoose';
import calculateWellnessScore from '../utils/wellnessScore.js';

export const PET_SPECIES = [
  'dog',
  'cat',
  'bird',
  'rabbit',
  'fish',
  'turtle',
  'hamster',
  'other',
];

export const PET_GENDERS = ['male', 'female', 'unknown'];

export const VACCINATION_STATUSES = [
  'up_to_date',
  'due_soon',
  'overdue',
  'not_applicable',
  'unknown',
];

const vaccinationItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Vaccine name is required'],
      trim: true,
      maxlength: 100,
    },
    date: {
      type: Date,
      required: [true, 'Vaccination date is required'],
    },
    nextDueDate: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
  },
  { _id: true }
);

const petSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Pet owner is required'],
    },
    name: {
      type: String,
      required: [true, 'Pet name is required'],
      trim: true,
      minlength: [1, 'Pet name must be at least 1 character'],
      maxlength: [60, 'Pet name cannot exceed 60 characters'],
    },
    species: {
      type: String,
      enum: {
        values: PET_SPECIES,
        message: 'Invalid pet species',
      },
      required: [true, 'Pet species is required'],
    },
    breed: {
      type: String,
      trim: true,
      maxlength: [80, 'Breed cannot exceed 80 characters'],
      default: '',
    },
    gender: {
      type: String,
      enum: {
        values: PET_GENDERS,
        message: 'Invalid gender option',
      },
      default: 'unknown',
    },
    dateOfBirth: {
      type: Date,
    },
    weight: {
      value: {
        type: Number,
        min: [0, 'Weight cannot be negative'],
        max: [500, 'Weight seems too high'],
      },
      unit: {
        type: String,
        enum: ['kg', 'g', 'lbs'],
        default: 'kg',
      },
    },
    color: {
      type: String,
      trim: true,
      maxlength: [60, 'Color cannot exceed 60 characters'],
      default: '',
    },
    photo: {
      type: String,
      trim: true,
      default: '',
    },
    vaccinationStatus: {
      type: String,
      enum: {
        values: VACCINATION_STATUSES,
        message: 'Invalid vaccination status',
      },
      default: 'unknown',
    },
    lastCheckupDate: {
      type: Date,
    },
    allergies: {
      type: [String],
      default: [],
    },
    medicalConditions: {
      type: [String],
      default: [],
    },
    specialCare: {
      type: String,
      trim: true,
      maxlength: [1000, 'Special care notes cannot exceed 1000 characters'],
      default: '',
    },
    ownerContact: {
      name: { type: String, trim: true, maxlength: 80, default: '' },
      phone: { type: String, trim: true, maxlength: 25, default: '' },
      email: { type: String, trim: true, maxlength: 120, default: '' },
    },
    emergencyContact: {
      name: { type: String, trim: true, maxlength: 80, default: '' },
      phone: { type: String, trim: true, maxlength: 25, default: '' },
      relation: { type: String, trim: true, maxlength: 60, default: '' },
    },
    vaccinations: {
      type: [vaccinationItemSchema],
      default: [],
    },
    careStats: {
      completedTasks: { type: Number, default: 0, min: 0 },
      overdueTasks: { type: Number, default: 0, min: 0 },
      upcomingTasks: { type: Number, default: 0, min: 0 },
    },
    wellnessScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 75,
    },
    wellnessLabel: {
      type: String,
      enum: ['Excellent', 'Good', 'Needs Attention'],
      default: 'Good',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

petSchema.index({ owner: 1 });
petSchema.index({ owner: 1, isActive: 1, species: 1 });

petSchema.virtual('age').get(function computeAge() {
  if (!this.dateOfBirth) return 'Unknown';
  const dob = new Date(this.dateOfBirth);
  if (Number.isNaN(dob.getTime())) return 'Unknown';

  const now = new Date();
  let months =
    (now.getFullYear() - dob.getFullYear()) * 12 +
    (now.getMonth() - dob.getMonth());
  if (now.getDate() < dob.getDate()) months -= 1;
  if (months < 0) return 'Newborn';

  const years = Math.floor(months / 12);
  const remMonths = months % 12;

  if (years === 0) {
    return `${remMonths || 1} mo${remMonths === 1 ? '' : 's'}`;
  }
  if (remMonths === 0) {
    return `${years} yr${years === 1 ? '' : 's'}`;
  }
  return `${years} yr${years === 1 ? '' : 's'} ${remMonths} mo${remMonths === 1 ? '' : 's'}`;
});

petSchema.pre('save', function syncWellness(next) {
  const result = calculateWellnessScore(this);
  this.wellnessScore = result.score;
  this.wellnessLabel = result.label;
  next();
});

// "Up to date" is only shown when the vaccine records say so.
// With records: overdue / due soon / up to date from the next due dates.
// Without records: a claimed "up to date" or "due soon" becomes "unknown".
export const deriveVaccinationStatus = (status, vaccinations) => {
  if (status === 'not_applicable') return status;
  const list = Array.isArray(vaccinations) ? vaccinations : [];
  if (list.length > 0) {
    const now = Date.now();
    const soon = now + 30 * 24 * 60 * 60 * 1000;
    const dues = list.map((v) => (v && v.nextDueDate ? new Date(v.nextDueDate).getTime() : null)).filter((d) => d !== null && !Number.isNaN(d));
    if (dues.some((d) => d < now)) return 'overdue';
    if (dues.some((d) => d <= soon)) return 'due_soon';
    return 'up_to_date';
  }
  if (status === 'up_to_date' || status === 'due_soon') return 'unknown';
  return status || 'unknown';
};

petSchema.pre('save', function setVaccinationStatus(next) {
  this.vaccinationStatus = deriveVaccinationStatus(this.vaccinationStatus, this.vaccinations);
  next();
});

petSchema.post('init', function showRealVaccinationStatus(doc) {
  if (doc.isSelected('vaccinations') && doc.isSelected('vaccinationStatus')) {
    doc.vaccinationStatus = deriveVaccinationStatus(doc.vaccinationStatus, doc.vaccinations);
  }
});

const Pet = mongoose.model('Pet', petSchema);

export default Pet;

