import { Router } from 'express';
import {
  createEmergencyContact,
  getEmergencyContacts,
  updateEmergencyContact,
} from '../controllers/emergencyController.js';
import protect from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/role.js';

const router = Router();

router.get('/contacts', getEmergencyContacts);
router.post('/contacts', protect, authorizeRoles('admin'), createEmergencyContact);
router.put('/contacts/:id', protect, authorizeRoles('admin'), updateEmergencyContact);

export default router;

