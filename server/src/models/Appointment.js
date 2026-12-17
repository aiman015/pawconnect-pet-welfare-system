import mongoose from 'mongoose';

export const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'rejected',
  'completed',
  'cancelled',
];

const appointmentSchema = new mongoose.Schema(
  {
    clinic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
      required: [true, 'Clinic is required'],
    },
    doctor: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Any Available Doctor',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
    },
    // Adopters have no private pet profile; they book for a listing instead.
    adoptablePet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AdoptablePet',
    },
    // Snapshot so the name is still shown if the pet/listing is later removed.
    petName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    time: {
      type: String,
      required: [true, 'Appointment time is required'],
      trim: true,
    },
    reason: {
      type: String,
      required: [true, 'Reason for visit is required'],
      trim: true,
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: {
        values: APPOINTMENT_STATUSES,
        message: 'Invalid appointment status',
      },
      default: 'pending',
    },
    vetResponseNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ user: 1, date: -1 });
appointmentSchema.index({ clinic: 1, date: 1, status: 1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;

