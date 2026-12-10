import { Router } from 'express';
import { getGuideBySpecies, getGuides } from '../controllers/guideController.js';

const router = Router();

router.get('/', getGuides);
router.get('/:species', getGuideBySpecies);

export default router;

