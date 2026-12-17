import { Router } from 'express';
import { body } from 'express-validator';
import {
  getMyVolunteerProfile,
  upsertMyVolunteerProfile,
  getVolunteerHistory,
  getOpportunities,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
  signupOpportunity,
  withdrawOpportunity,
  completeOpportunity,
} from '../controllers/volunteerController.js';
import { VOLUNTEER_ACTIVITY_TYPES } from '../models/VolunteerOpportunity.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { futureDateRule } from '../utils/validators.js';

const router = Router();

router.param('id', validateObjectId('id'));

const createOpportunityValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Opportunity title is required')
    .isLength({ max: 120 }),
  body('type')
    .isIn(VOLUNTEER_ACTIVITY_TYPES)
    .withMessage('Valid volunteer activity type is required'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 1000 }),
  body('location.city')
    .trim()
    .notEmpty()
    .withMessage('City is required'),
  body('date').isISO8601().withMessage('Valid event date is required'),
  futureDateRule('date', 'Event date'),
  body('estimatedHours')
    .optional()
    .isFloat({ min: 0.5, max: 48 })
    .withMessage('Estimated hours must be between 0.5 and 48'),
  body('requiredVolunteers')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Required volunteers must be between 1 and 100'),
];

router.get('/profile/me', protect, getMyVolunteerProfile);
router.put('/profile/me', protect, upsertMyVolunteerProfile);
router.get('/history', protect, getVolunteerHistory);

router.get('/opportunities', optionalAuth, getOpportunities);
router.post(
  '/opportunities',
  protect,
  authorizeRoles('shelter', 'rescuer', 'vet', 'admin'),
  createOpportunityValidation,
  validate,
  createOpportunity
);
router.put(
  '/opportunities/:id',
  protect,
  authorizeRoles('shelter', 'rescuer', 'vet', 'admin'),
  updateOpportunity
);
router.delete(
  '/opportunities/:id',
  protect,
  authorizeRoles('shelter', 'rescuer', 'vet', 'admin'),
  deleteOpportunity
);
router.post('/opportunities/:id/signup', protect, signupOpportunity);
router.post('/opportunities/:id/withdraw', protect, withdrawOpportunity);
router.patch(
  '/opportunities/:id/complete',
  protect,
  authorizeRoles('shelter', 'rescuer', 'vet', 'admin'),
  completeOpportunity
);

export default router;

