import { Router } from 'express';
import { body } from 'express-validator';
import {
  createPet,
  deletePet,
  getMyPets,
  getPetById,
  updatePet,
  uploadPetPhotoHandler,
} from '../controllers/petController.js';
import { PET_GENDERS, PET_SPECIES, VACCINATION_STATUSES } from '../models/Pet.js';
import protect from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { uploadPetPhoto } from '../middleware/upload.js';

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
  body('weight.value')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0, max: 500 })
    .withMessage('Weight must be between 0 and 500.'),
  body('specialCare')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Special care notes cannot exceed 1000 characters.'),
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
  body('weight.value')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0, max: 500 })
    .withMessage('Weight must be between 0 and 500.'),
];

router.route('/').get(getMyPets).post(createPetRules, validate, createPet);

router.param('id', validateObjectId('id'));

router
  .route('/:id')
  .get(getPetById)
  .put(updatePetRules, validate, updatePet)
  .delete(deletePet);

router.post('/:id/photo', uploadPetPhoto.single('photo'), uploadPetPhotoHandler);

export default router;

