import { Router, RequestHandler } from 'express';
import { getHealthScore } from '../controllers/scoreController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);
router.get('/', getHealthScore as RequestHandler);

export default router;
