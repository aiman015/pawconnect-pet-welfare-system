import crypto from 'crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export const USER_ROLES = [
  'owner',
  'adopter',
  'rescuer',
  'vet',
  'shelter',
  'donor',
  'admin',
];

export const PUBLIC_REGISTRATION_ROLES = USER_ROLES.filter(
  (role) => role !== 'admin'
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Invalid user role selected',
      },
      default: 'owner',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [25, 'Phone number cannot exceed 25 characters'],
      default: '',
    },
    city: {
      type: String,
      trim: true,
      maxlength: [60, 'City name cannot exceed 60 characters'],
      default: '',
    },
    area: {
      type: String,
      trim: true,
      maxlength: [80, 'Area cannot exceed 80 characters'],
      default: '',
    },
    avatar: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpire: {
      type: Date,
      select: false,
    },
    notifications: {
      emailAlerts: { type: Boolean, default: true },
      careReminders: { type: Boolean, default: true },
      rescueAlerts: { type: Boolean, default: true },
      adoptionUpdates: { type: Boolean, default: true },
    },
    adoptionPreferences: {
      preferredSpecies: { type: String, default: 'any' },
      livingType: {
        type: String,
        enum: ['house', 'apartment', 'hostel', 'farm'],
        default: 'house',
      },
      familyMembers: { type: Number, default: 2, min: 1 },
      hasChildren: { type: Boolean, default: false },
      otherPets: { type: String, default: 'none' },
      experienceLevel: {
        type: String,
        enum: ['first-time', 'some-experience', 'experienced'],
        default: 'some-experience',
      },
      hoursAvailablePerDay: { type: Number, default: 3, min: 0.5 },
      monthlyBudget: { type: Number, default: 8000, min: 0 },
      preferredSize: {
        type: String,
        enum: ['any', 'small', 'medium', 'large'],
        default: 'any',
      },
      preferredTemperament: { type: String, default: 'gentle' },
    },
    adoptionPreferencesSaved: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ city: 1, area: 1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(
  candidatePassword
) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.generateAuthToken = function generateAuthToken() {
  return jwt.sign(
    {
      id: this._id,
      email: this.email,
      role: this.role,
      name: this.name,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
};

userSchema.methods.createPasswordResetToken = function createPasswordResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(rawToken)
    .digest('hex');
  this.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
  return rawToken;
};

const User = mongoose.model('User', userSchema);

export default User;