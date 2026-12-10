import { Router } from 'express';
import { body } from 'express-validator';
import { submitContentFlag } from '../controllers/flagController.js';
import { FLAG_REASONS, FLAG_TARGET_TYPES } from '../models/ContentFlag.js';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  protect,
  [
    body('targetType')
      .isIn(FLAG_TARGET_TYPES)
      .withMessage('Valid targetType is required.'),
    body('targetId').notEmpty().withMessage('targetId is required.'),
    body('reason')
      .isIn(FLAG_REASONS)
      .withMessage('Please choose a valid report reason.'),
    body('details').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  submitContentFlag
);

export default router;

