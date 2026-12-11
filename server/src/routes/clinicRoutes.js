import { Router } from 'express';
import { body } from 'express-validator';
import {
  addClinicReview,
  createClinic,
  deleteClinic,
  getClinicById,
  getClinicFilterOptions,
  getClinics,
  getMyClinics,
  updateClinic,
} from '../controllers/clinicController.js';
import protect from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { emailRule, phoneRule, urlRule } from '../utils/validators.js';

const router = Router();

router.param('id', validateObjectId('id'));

router.get('/', getClinics);
router.get('/filters', getClinicFilterOptions);
router.get('/my', protect, authorizeRoles('vet', 'admin'), getMyClinics);
router.get('/:id', getClinicById);

router.post(
  '/',
  protect,
  authorizeRoles('vet', 'admin'),
  [
    body('name').trim().notEmpty().withMessage('Clinic name is required.'),
    body('address').trim().notEmpty().withMessage('Address is required.'),
    body('city').trim().notEmpty().withMessage('City is required.'),
    phoneRule('phone', { required: true }),
    emailRule('email'),
    urlRule('website'),
    body('location.coordinates')
      .isArray({ min: 2, max: 2 })
      .withMessage('Coordinates [lng, lat] are required.'),
  ],
  validate,
  createClinic
);

router.put(
  '/:id',
  protect,
  authorizeRoles('vet', 'admin'),
  [
    phoneRule('phone'),
    emailRule('email'),
    urlRule('website'),
  ],
  validate,
  updateClinic
);

router.delete(
  '/:id',
  protect,
  authorizeRoles('vet', 'admin'),
  deleteClinic
);

router.post(
  '/:id/reviews',
  protect,
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be between 1 and 5.'),
    body('comment')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Review cannot exceed 500 characters.'),
  ],
  validate,
  addClinicReview
);

export default router;

