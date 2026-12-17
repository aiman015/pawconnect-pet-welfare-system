import { Router } from 'express';
import { body } from 'express-validator';
import {
  addRescueUpdate,
  assignRescuer,
  createRescueCase,
  deleteRescueCase,
  getRescueCaseById,
  getRescueCases,
  releaseRescueCase,
  updateRescueCase,
  updateRescueStatus,
} from '../controllers/rescueController.js';
import {
  RESCUE_CONDITIONS,
  RESCUE_STATUSES,
  RESCUE_URGENCIES,
} from '../models/RescueCase.js';
import protect, { optionalAuth } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import upload from '../middleware/upload.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { jsonContactRule, notFutureDateTimeRule } from '../utils/validators.js';

const router = Router();

router.param('id', validateObjectId('id'));

router.get('/', optionalAuth, getRescueCases);
router.get('/:id', optionalAuth, getRescueCaseById);

router.post(
  '/',
  protect,
  upload.array('photos', 5),
  [
    body('animalType')
      .trim()
      .notEmpty()
      .withMessage('Animal type is required.'),
    body('description')
      .trim()
      .notEmpty()
      .withMessage('Description is required.')
      .isLength({ max: 1500 })
      .withMessage('Description cannot exceed 1500 characters.'),
    body('condition')
      .notEmpty()
      .withMessage('Condition is required.')
      .isIn(RESCUE_CONDITIONS)
      .withMessage('Invalid condition selected.'),
    body('urgency')
      .optional()
      .isIn(RESCUE_URGENCIES)
      .withMessage('Invalid urgency level.'),
    notFutureDateTimeRule('dateTime', 'Date & time spotted'),
    jsonContactRule('reporterContact'),
  ],
  validate,
  createRescueCase
);

router.put('/:id', protect, updateRescueCase);
router.delete('/:id', protect, deleteRescueCase);

router.patch(
  '/:id/status',
  protect,
  authorizeRoles('rescuer', 'shelter', 'vet', 'admin'),
  upload.single('photo'),
  [
    body('status')
      .notEmpty()
      .isIn(RESCUE_STATUSES)
      .withMessage('Invalid rescue pipeline status.'),
  ],
  validate,
  updateRescueStatus
);

router.patch(
  '/:id/assign',
  protect,
  authorizeRoles('rescuer', 'shelter', 'admin'),
  assignRescuer
);

router.patch(
  '/:id/release',
  protect,
  authorizeRoles('rescuer', 'shelter', 'admin'),
  releaseRescueCase
);
router.post(
  '/:id/updates',
  protect,
  upload.single('photo'),
  [body('text').trim().notEmpty().isLength({ max: 1000 })],
  validate,
  addRescueUpdate
);

export default router;

