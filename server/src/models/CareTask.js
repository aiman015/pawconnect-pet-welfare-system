import mongoose from 'mongoose';

export const TASK_CATEGORIES = [
  'feeding',
  'water',
  'walking',
  'grooming',
  'bathing',
  'nail-trimming',
  'cleaning',
  'vaccination',
  'deworming',
  'medicine',
  'vet-checkup',
  'special-care',
  'other',
];

export const TASK_FREQUENCIES = ['once', 'daily', 'weekly', 'monthly'];

export const TASK_STATUSES = ['pending', 'completed', 'overdue'];

const completionHistorySchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },
  },
  { _id: false }
);

const careTaskSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
    },
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
      required: [true, 'Pet is required'],
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    category: {
      type: String,
      enum: {
        values: TASK_CATEGORIES,
        message: 'Invalid task category',
      },
      default: 'other',
    },
    frequency: {
      type: String,
      enum: {
        values: TASK_FREQUENCIES,
        message: 'Invalid task frequency',
      },
      default: 'once',
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    time: {
      type: String,
      trim: true,
      default: '09:00',
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be in HH:mm format'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Invalid task status',
      },
      default: 'pending',
    },
    completedAt: {
      type: Date,
    },
    completionHistory: {
      type: [completionHistorySchema],
      default: [],
    },
    reminderEnabled: {
      type: Boolean,
      default: true,
    },
    // Daily routines are not carried as debt: a day that passed without the
    // task being done is counted here and the task moves on to today.
    missedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastMissedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

careTaskSchema.index({ owner: 1 });
careTaskSchema.index({ pet: 1 });
careTaskSchema.index({ dueDate: 1 });
careTaskSchema.index({ owner: 1, status: 1, dueDate: 1 });

const CareTask = mongoose.model('CareTask', careTaskSchema);

export default CareTask;

