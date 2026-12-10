import { Router } from 'express';
import { getMyDonations } from '../controllers/campaignController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/mine', protect, getMyDonations);

export default router;

