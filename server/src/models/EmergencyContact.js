import mongoose from 'mongoose';

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      enum: ['national', 'city-rescue', 'wildlife', 'poison-control', 'shelter', 'vet-hospital'],
      default: 'city-rescue',
    },
    city: { type: String, trim: true, default: 'National' },
    phone: { type: String, required: true, trim: true, maxlength: 40 },
    availability: { type: String, trim: true, default: '24/7' },
    description: { type: String, trim: true, maxlength: 250, default: '' },
    // true only when the organisation itself says the number takes WhatsApp
    whatsapp: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const EmergencyContact = mongoose.model(
  'EmergencyContact',
  emergencyContactSchema
);

export default EmergencyContact;

