import { Router } from 'express';
import { body } from 'express-validator';
import {
  createAppointment,
  getClinicAppointments,
  getAppointmentById,
  getClinicAvailableSlots,
  getMyAppointments,
  updateAppointmentStatus,
} from '../controllers/appointmentController.js';
import { APPOINTMENT_STATUSES } from '../models/Appointment.js';
import protect from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';

const router = Router();

router.get('/slots', getClinicAvailableSlots);

router.use(protect);

router.post(
  '/',
  [
    body('clinic').notEmpty().withMessage('Clinic is required.'),
    body('date').isISO8601().withMessage('Valid appointment date is required.'),
    body('time').trim().notEmpty().withMessage('Appointment time is required.'),
    body('adoptablePet').optional({ checkFalsy: true }).isMongoId().withMessage('Invalid adoptable pet.'),
    body('reason')
      .trim()
      .notEmpty()
      .withMessage('Reason for visit is required.')
      .isLength({ max: 500 })
      .withMessage('Reason cannot exceed 500 characters.'),
  ],
  validate,
  createAppointment
);

router.get('/my', getMyAppointments);
router.get(
  '/clinic',
  authorizeRoles('vet', 'admin'),
  getClinicAppointments
);

router.get('/:id', validateObjectId('id'), getAppointmentById);

router.patch(
  '/:id/status',
  validateObjectId('id'),
  [
    body('status')
      .isIn(APPOINTMENT_STATUSES)
      .withMessage('Invalid appointment status.'),
    body('vetResponseNote').optional().isLength({ max: 500 }),
  ],
  validate,
  updateAppointmentStatus
);

export default router;

