import { Router, RequestHandler } from 'express';
import { getStreak, logNoSpendDay } from '../controllers/gamificationController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);
router.get('/', getStreak as RequestHandler);
router.post('/no-spend', logNoSpendDay as RequestHandler);

export default router;
