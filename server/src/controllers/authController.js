import crypto from 'crypto';
import env from '../config/env.js';
import User, { PUBLIC_REGISTRATION_ROLES } from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { apiSuccess } from '../utils/apiResponse.js';
import { AUTH_COOKIE_NAME } from '../middleware/auth.js';
import { resolveUploadedFile } from '../middleware/upload.js';

const getCookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'strict' : 'lax',
  path: '/',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days (1 month)
});

const sendAuthResponse = (res, user, message, statusCode = 200) => {
  const token = user.generateAuthToken();
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());

  return apiSuccess(
    res,
    {
      user: user.toJSON(),
    },
    message,
    statusCode
  );
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, city, area } = req.body;

  if (role === 'admin') {
    throw new ApiError(
      403,
      'Administrator accounts cannot be self-registered.'
    );
  }

  const chosenRole = role || 'owner';
  if (!PUBLIC_REGISTRATION_ROLES.includes(chosenRole)) {
    throw new ApiError(422, 'Invalid role selected.', [
      { field: 'role', message: 'Please select a valid community role.' },
    ]);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.', [
      { field: 'email', message: 'This email is already registered.' },
    ]);
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role: chosenRole,
    phone: phone || '',
    city: city || '',
    area: area || '',
  });

  return sendAuthResponse(
    res,
    user,
    'Welcome to PawConnect! Your account has been created.',
    201
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email).toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+password'
  );

  // Never leak whether the email exists
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Your account has been deactivated. Please contact support.'
    );
  }

  return sendAuthResponse(res, user, 'Signed in successfully.');
});

export const getMe = asyncHandler(async (req, res) => {
  return apiSuccess(res, { user: req.user }, 'Profile fetched successfully.');
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const { name, phone, city, area, bio, notifications } = req.body;

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (city !== undefined) user.city = city;
  if (area !== undefined) user.area = area;
  if (bio !== undefined) user.bio = bio;

  if (notifications !== undefined) {
    let parsedNotifications = notifications;
    if (typeof notifications === 'string') {
      try {
        parsedNotifications = JSON.parse(notifications);
      } catch {
        throw new ApiError(422, 'Invalid notification preferences format.', [
          { field: 'notifications', message: 'Invalid JSON payload' },
        ]);
      }
    }
    if (parsedNotifications && typeof parsedNotifications === 'object') {
      user.notifications = {
        emailAlerts:
          parsedNotifications.emailAlerts ?? user.notifications.emailAlerts,
        careReminders:
          parsedNotifications.careReminders ?? user.notifications.careReminders,
        rescueAlerts:
          parsedNotifications.rescueAlerts ?? user.notifications.rescueAlerts,
        adoptionUpdates:
          parsedNotifications.adoptionUpdates ??
          user.notifications.adoptionUpdates,
      };
    }
  }

  const wantsAvatarRemoved =
    req.body.removeAvatar === true || req.body.removeAvatar === 'true';

  if (req.file) {
    const uploaded = await resolveUploadedFile(req.file, 'pawconnect/avatars');
    if (uploaded?.url) {
      user.avatar = uploaded.url;
    }
  } else if (wantsAvatarRemoved) {
    // Owner pressed "Remove Picture": go back to the initials avatar.
    user.avatar = '';
  } else if (typeof req.body.avatar === 'string' && req.body.avatar.trim()) {
    user.avatar = req.body.avatar.trim();
  }

  await user.save();

  return apiSuccess(
    res,
    { user: user.toJSON() },
    'Profile updated successfully.'
  );
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.', [
      { field: 'currentPassword', message: 'Current password does not match.' },
    ]);
  }

  user.password = newPassword;
  await user.save();

  return sendAuthResponse(
    res,
    user,
    'Password changed successfully.'
  );
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const normalizedEmail = String(req.body.email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  let devResetInfo = null;

  if (user && user.isActive) {
    const rawToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${env.clientUrl.split(',')[0].trim()}/reset-password/${rawToken}`;

    console.log('=====================================================');
    console.log('[PawConnect Simulated Email] Password Reset Request');
    console.log(`To: ${user.email}`);
    console.log(`Reset Link: ${resetUrl}`);
    console.log('Expires in: 15 minutes');
    console.log('=====================================================');

    if (!env.isProd) {
      devResetInfo = { resetUrl, resetToken: rawToken };
    }
  }

  return apiSuccess(
    res,
    devResetInfo,
    'If an account with that email exists, a password reset link has been sent.'
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+resetPasswordToken +resetPasswordExpire');

  if (!user) {
    throw new ApiError(
      400,
      'Password reset link is invalid or has expired. Please request a new one.'
    );
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Your account has been deactivated. Please contact support.'
    );
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  return sendAuthResponse(
    res,
    user,
    'Password reset successful. You are now signed in.'
  );
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'strict' : 'lax',
    path: '/',
  });

  return apiSuccess(res, null, 'Signed out successfully.');
});

