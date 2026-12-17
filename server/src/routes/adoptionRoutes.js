import { Router } from 'express';
import { body } from 'express-validator';
import {
  CLOSE_LISTING_STATUSES,
  closeAdoptablePet,
  createAdoptablePet,
  deleteAdoptablePet,
  getAdoptablePetById,
  getAdoptablePets,
  getMyAdoptionRequests,
  getReceivedAdoptionRequests,
  getRecommendedPets,
  savePreferences,
  submitAdoptionRequest,
  updateAdoptablePet,
  updateAdoptionRequestStatus,
} from '../controllers/adoptionController.js';
import {
  ADOPTION_REQUEST_STATUSES,
  ADOPTION_REQUEST_TYPES,
} from '../models/AdoptionRequest.js';
import protect, { optionalAuth } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import upload from '../middleware/upload.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { nonNegativeNumberRule } from '../utils/validators.js';

const router = Router();

router.param('id', validateObjectId('id'));
router.param('requestId', validateObjectId('requestId'));

router.get('/', optionalAuth, getAdoptablePets);
router.get('/recommended', protect, getRecommendedPets);
router.put(
  '/preferences',
  protect,
  [
    nonNegativeNumberRule('familyMembers', 'Family members', { max: 30 }),
    nonNegativeNumberRule('hoursAvailablePerDay', 'Available time per day', { max: 24 }),
    nonNegativeNumberRule('monthlyBudget', 'Monthly budget', { max: 1000000 }),
  ],
  validate,
  savePreferences
);
router.get('/requests/mine', protect, getMyAdoptionRequests);
router.get(
  '/requests/received',
  protect,
  authorizeRoles('shelter', 'rescuer', 'admin'),
  getReceivedAdoptionRequests
);
router.patch(
  '/requests/:requestId/status',
  protect,
  [
    body('status')
      .isIn(ADOPTION_REQUEST_STATUSES)
      .withMessage('Invalid request status.'),
  ],
  validate,
  updateAdoptionRequestStatus
);

router.get('/:id', optionalAuth, getAdoptablePetById);

router.post(
  '/',
  protect,
  authorizeRoles('shelter', 'rescuer', 'admin'),
  upload.array('photos', 5),
  [
    body('name').trim().notEmpty().isLength({ max: 60 }).withMessage('Pet name is required.'),
    body('species').trim().notEmpty().isLength({ max: 40 }).withMessage('Species is required.'),
    body('age').trim().notEmpty().isLength({ max: 40 }).withMessage('Age is required.'),
    body('rescueStory').optional().isLength({ max: 1500 }),
    nonNegativeNumberRule('adoptionFee', 'Adoption fee', { max: 500000 }),
  ],
  validate,
  createAdoptablePet
);

router.put(
  '/:id',
  protect,
  authorizeRoles('shelter', 'rescuer', 'admin'),
  [nonNegativeNumberRule('adoptionFee', 'Adoption fee', { max: 500000 })],
  validate,
  updateAdoptablePet
);
router.patch(
  '/:id/close',
  protect,
  authorizeRoles('shelter', 'rescuer', 'admin'),
  [
    body('status')
      .isIn(CLOSE_LISTING_STATUSES)
      .withMessage('Status must be adopted, fostered or withdrawn.'),
  ],
  validate,
  closeAdoptablePet
);
router.delete(
  '/:id',
  protect,
  authorizeRoles('shelter', 'rescuer', 'admin'),
  deleteAdoptablePet
);

router.post(
  '/:id/request',
  protect,
  [
    body('type')
      .isIn(ADOPTION_REQUEST_TYPES)
      .withMessage('Type must be adopt or foster.'),
    body('message')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Message cannot exceed 1000 characters.'),
  ],
  validate,
  submitAdoptionRequest
);

export default router;

