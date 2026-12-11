import { Router } from 'express';
import { body } from 'express-validator';
import {
  createLostFoundPost,
  deleteLostFoundPost,
  getLostFoundMatches,
  getLostFoundPostById,
  getLostFoundPosts,
  updateLostFoundPost,
  updateLostFoundStatus,
} from '../controllers/lostFoundController.js';
import { LOST_FOUND_TYPES } from '../models/LostFoundPost.js';
import protect, { optionalAuth } from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { jsonContactRule, notFutureDateTimeRule } from '../utils/validators.js';

const router = Router();

router.param('id', validateObjectId('id'));

router.get('/', optionalAuth, getLostFoundPosts);
router.get('/:id', optionalAuth, getLostFoundPostById);
router.get('/:id/matches', optionalAuth, getLostFoundMatches);

router.post(
  '/',
  protect,
  upload.array('photos', 5),
  [
    body('type').isIn(LOST_FOUND_TYPES).withMessage('Type must be lost or found.'),
    body('species').trim().notEmpty().isLength({ max: 40 }).withMessage('Species is required.'),
    body('color').trim().notEmpty().isLength({ max: 60 }).withMessage('Color is required.'),
    body('description').optional().isLength({ max: 1200 }),
    body('petName').optional().isLength({ max: 60 }),
    notFutureDateTimeRule('dateTime', 'Date & time'),
    jsonContactRule('contact'),
  ],
  validate,
  createLostFoundPost
);

router.put('/:id', protect, updateLostFoundPost);
router.patch('/:id/status', protect, updateLostFoundStatus);
router.delete('/:id', protect, deleteLostFoundPost);

export default router;

