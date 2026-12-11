import mongoose from 'mongoose';

const timingSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      required: true,
    },
    open: { type: String, default: '09:00' },
    close: { type: String, default: '21:00' },
    isClosed: { type: Boolean, default: false },
  },
  { _id: false }
);

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    specialization: { type: String, required: true, trim: true, maxlength: 100 },
    qualification: { type: String, trim: true, maxlength: 120, default: 'DVM' },
    photo: { type: String, trim: true, default: '' },
    availability: { type: String, trim: true, maxlength: 120, default: 'Mon–Sat' },
  },
  { _id: true }
);

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, trim: true, default: 'Pet Parent' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 500, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const clinicSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Clinic name is required'],
      trim: true,
      maxlength: 120,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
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
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Clinic coordinates [lng, lat] are required'],
        validate: {
          validator: (arr) =>
            Array.isArray(arr) &&
            arr.length === 2 &&
            arr.every((n) => typeof n === 'number' && Number.isFinite(n)),
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
    },
    // Vets must enter a phone in the Vet Console (checked in clinicRoutes).
    // Listings added from public sources may not have a verified number yet.
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    // The clinic's own website. The Contact / On-Call button opens this first.
    website: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    // A verified public listing or booking page, used when there is no website.
    contactUrl: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    timings: {
      type: [timingSchema],
      default: [],
    },
    services: {
      type: [String],
      default: [],
    },
    petTypesTreated: {
      type: [String],
      default: ['dog', 'cat'],
    },
    isEmergency: {
      type: Boolean,
      default: false,
    },
    homeVisit: {
      type: Boolean,
      default: false,
    },
    doctors: {
      type: [doctorSchema],
      default: [],
    },
    images: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      // starts at 0 and only changes when real users leave reviews
      default: 0,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    reviews: {
      type: [reviewSchema],
      default: [],
    },
    isVerified: {
      type: Boolean,
      default: false,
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

clinicSchema.index({ location: '2dsphere' });
clinicSchema.index({ city: 1, area: 1 });
clinicSchema.index({ isEmergency: 1, homeVisit: 1 });
clinicSchema.index({ services: 1 });
clinicSchema.index({ petTypesTreated: 1 });
clinicSchema.index({ owner: 1 });

const Clinic = mongoose.model('Clinic', clinicSchema);

export default Clinic;

