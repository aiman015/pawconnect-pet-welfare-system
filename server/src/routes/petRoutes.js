import { Router } from 'express';
import { body } from 'express-validator';
import {
  createPet,
  deletePet,
  getMyPets,
  getPetById,
  removePetPhotoHandler,
  updatePet,
  uploadPetPhotoHandler,
} from '../controllers/petController.js';
import { PET_GENDERS, PET_SPECIES, VACCINATION_STATUSES } from '../models/Pet.js';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { uploadPetPhoto } from '../middleware/upload.js';
import {
  emailRule,
  pastDateRule,
  phoneRule,
} from '../utils/validators.js';

const WEIGHT_LIMITS = { kg: 150, g: 150000, lbs: 330 };

// Weight must be above zero and sensible for the chosen unit.
const weightRule = body('weight.value')
  .optional({ values: 'falsy' })
  .custom((value, { req }) => {
    const num = Number(value);
    if (!Number.isFinite(num)) throw new Error('Weight must be a number.');
    if (num <= 0) throw new Error('Weight must be more than zero.');
    const unit = req.body.weight?.unit || 'kg';
    const max = WEIGHT_LIMITS[unit] || 150;
    if (num > max) throw new Error(`Weight cannot be more than ${max} ${unit}.`);
    return true;
  });

// Contact numbers, emails and dates shared by create and update.
const contactAndDateRules = [
  phoneRule('ownerContact.phone', { label: 'Owner phone' }),
  emailRule('ownerContact.email', { label: 'Owner email' }),
  phoneRule('emergencyContact.phone', { label: 'Emergency phone' }),
  pastDateRule('dateOfBirth', 'Date of birth'),
  pastDateRule('lastCheckupDate', 'Last checkup date'),
  pastDateRule('vaccinations.*.date', 'Vaccination date'),
];

const router = Router();

router.use(protect);

const createPetRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Pet name is required.')
    .isLength({ max: 60 })
    .withMessage('Pet name cannot exceed 60 characters.'),
  body('species')
    .notEmpty()
    .withMessage('Species is required.')
    .isIn(PET_SPECIES)
    .withMessage('Invalid pet species selected.'),
  body('gender')
    .optional({ values: 'falsy' })
    .isIn(PET_GENDERS)
    .withMessage('Invalid gender selection.'),
  body('vaccinationStatus')
    .optional({ values: 'falsy' })
    .isIn(VACCINATION_STATUSES)
    .withMessage('Invalid vaccination status.'),
  weightRule,
  body('specialCare')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Special care notes cannot exceed 1000 characters.'),
  ...contactAndDateRules,
];

const updatePetRules = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Pet name cannot be empty.')
    .isLength({ max: 60 })
    .withMessage('Pet name cannot exceed 60 characters.'),
  body('species')
    .optional()
    .isIn(PET_SPECIES)
    .withMessage('Invalid pet species selected.'),
  body('gender')
    .optional({ values: 'falsy' })
    .isIn(PET_GENDERS)
    .withMessage('Invalid gender selection.'),
  body('vaccinationStatus')
    .optional({ values: 'falsy' })
    .isIn(VACCINATION_STATUSES)
    .withMessage('Invalid vaccination status.'),
  weightRule,
  body('photo')
    .optional()
    .isString()
    .withMessage('Invalid photo value.'),
  ...contactAndDateRules,
];

router.route('/').get(getMyPets).post(createPetRules, validate, createPet);

router.param('id', validateObjectId('id'));

router
  .route('/:id')
  .get(getPetById)
  .put(updatePetRules, validate, updatePet)
  .delete(deletePet);

router
  .route('/:id/photo')
  .post(uploadPetPhoto.single('photo'), uploadPetPhotoHandler)
  .delete(removePetPhotoHandler);

export default router;

