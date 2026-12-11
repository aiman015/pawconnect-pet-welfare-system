import { Router } from 'express';
import { body, param } from 'express-validator';
import rateLimit from 'express-rate-limit';
import {
  changePassword,
  forgotPassword,
  getMe,
  login,
  logout,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/authController.js';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { isValidPhone, PHONE_MESSAGE } from '../utils/validators.js';
import upload from '../middleware/upload.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      'Too many authentication attempts. Please wait a few minutes and try again.',
    data: null,
    errors: null,
  },
});

const passwordStrengthValidator = (field = 'password') =>
  body(field)
    .isString()
    .withMessage('Password is required.')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.')
    .matches(/[A-Z]/)
    .withMessage('Password must include at least one uppercase letter.')
    .matches(/[a-z]/)
    .withMessage('Password must include at least one lowercase letter.')
    .matches(/[0-9]/)
    .withMessage('Password must include at least one number.');

router.post(
  '/register',
  authLimiter,
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Full name is required.')
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters.'),
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required.')
      .isEmail()
      .withMessage('Please provide a valid email address.'),
    passwordStrengthValidator('password'),
    body('phone')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 25 })
      .withMessage('Phone number cannot exceed 25 characters.')
      .bail()
      .custom((value) => isValidPhone(value))
      .withMessage(PHONE_MESSAGE),
    body('city')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 60 })
      .withMessage('City cannot exceed 60 characters.'),
    body('area')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 80 })
      .withMessage('Area cannot exceed 80 characters.'),
  ],
  validate,
  register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required.')
      .isEmail()
      .withMessage('Please provide a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  login
);

router.post('/logout', logout);

router.get('/me', protect, getMe);

router.put(
  '/profile',
  protect,
  upload.single('avatar'),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters.'),
    body('phone')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 25 })
      .withMessage('Phone number cannot exceed 25 characters.')
      .bail()
      .custom((value) => isValidPhone(value))
      .withMessage(PHONE_MESSAGE),
    body('city')
      .optional()
      .trim()
      .isLength({ max: 60 })
      .withMessage('City cannot exceed 60 characters.'),
    body('area')
      .optional()
      .trim()
      .isLength({ max: 80 })
      .withMessage('Area cannot exceed 80 characters.'),
    body('bio')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Bio cannot exceed 500 characters.'),
  ],
  validate,
  updateProfile
);

router.put(
  '/change-password',
  protect,
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required.'),
    passwordStrengthValidator('newPassword'),
  ],
  validate,
  changePassword
);

router.post(
  '/forgot-password',
  authLimiter,
  [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required.')
      .isEmail()
      .withMessage('Please provide a valid email address.'),
  ],
  validate,
  forgotPassword
);

router.post(
  '/reset-password/:token',
  authLimiter,
  [
    param('token')
      .trim()
      .isLength({ min: 10 })
      .withMessage('Invalid reset token.'),
    passwordStrengthValidator('password'),
  ],
  validate,
  resetPassword
);

export default router;

