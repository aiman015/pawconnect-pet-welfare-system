import mongoose from 'mongoose';

const suppliesItemSchema = new mongoose.Schema(
  {
    item: { type: String, required: true, trim: true, maxlength: 80 },
    quantity: { type: Number, required: true, min: 1, default: 1 },
  },
  { _id: false }
);

const donationSchema = new mongoose.Schema(
  {
    campaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    donorName: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Generous Supporter',
    },
    amount: {
      type: Number,
      required: [true, 'Donation amount is required'],
      min: [1, 'Donation amount must be at least 1'],
      max: [5000000, 'Maximum single simulated donation is 5,000,000'],
    },
    category: {
      type: String,
      trim: true,
      default: 'emergency-rescue',
    },
    message: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    type: {
      type: String,
      enum: ['one-time', 'monthly'],
      default: 'one-time',
    },
    suppliesItems: {
      type: [suppliesItemSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['success'],
      default: 'success',
    },
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

donationSchema.index({ campaign: 1, createdAt: -1 });
donationSchema.index({ donor: 1, createdAt: -1 });

const Donation = mongoose.model('Donation', donationSchema);

export default Donation;

