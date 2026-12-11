import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCampaigns,
  getCampaignById,
  getCampaignSupporters,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  donateToCampaign,
} from '../controllers/campaignController.js';
import { CAMPAIGN_CATEGORIES } from '../models/Campaign.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { upload } from '../middleware/upload.js';
import { futureDateRule } from '../utils/validators.js';

const router = Router();

router.param('id', validateObjectId('id'));

const createCampaignValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Campaign title is required')
    .isLength({ max: 120 }),
  body('petName')
    .trim()
    .notEmpty()
    .withMessage('Pet name is required')
    .isLength({ max: 60 }),
  body('story')
    .trim()
    .notEmpty()
    .withMessage('Story is required')
    .isLength({ max: 2000 }),
  body('treatmentRequired')
    .trim()
    .notEmpty()
    .withMessage('Treatment or supply need is required'),
  body('category')
    .isIn(CAMPAIGN_CATEGORIES)
    .withMessage('Valid donation category is required'),
  body('targetAmount')
    .isFloat({ min: 100, max: 10000000 })
    .withMessage('Target amount must be between 100 and 10,000,000'),
  futureDateRule('deadline', 'Deadline'),
];

const donationValidation = [
  body('amount')
    .isFloat({ min: 1, max: 5000000 })
    .withMessage('Donation amount must be between 1 and 5,000,000'),
  body('type')
    .optional()
    .isIn(['one-time', 'monthly'])
    .withMessage('Donation type must be one-time or monthly'),
];

router.get('/', optionalAuth, getCampaigns);
router.get('/:id', getCampaignById);
router.get('/:id/supporters', getCampaignSupporters);

router.post(
  '/',
  protect,
  authorizeRoles('shelter', 'rescuer', 'admin'),
  upload.single('photo'),
  createCampaignValidation,
  validate,
  createCampaign
);

router.put(
  '/:id',
  protect,
  authorizeRoles('shelter', 'rescuer', 'admin'),
  upload.single('photo'),
  updateCampaign
);

router.delete(
  '/:id',
  protect,
  authorizeRoles('shelter', 'rescuer', 'admin'),
  deleteCampaign
);

router.post(
  '/:id/donate',
  optionalAuth,
  donationValidation,
  validate,
  donateToCampaign
);

export default router;

