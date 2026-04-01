import { Router, RequestHandler } from 'express';
import { simulate, getSimulations } from '../controllers/simulatorController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);
router.post('/', simulate as RequestHandler);
router.get('/', getSimulations as RequestHandler);

export default router;
