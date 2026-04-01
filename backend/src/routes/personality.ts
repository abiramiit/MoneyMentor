import { Router, RequestHandler } from 'express';
import { getPersonality } from '../controllers/personalityController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);
router.get('/', getPersonality as RequestHandler);

export default router;
