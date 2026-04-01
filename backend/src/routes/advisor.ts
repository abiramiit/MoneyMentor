import { Router, RequestHandler } from 'express';
import { getLifeEventAdvice, getCoupleFinancialPlan, invitePartner } from '../controllers/advisorController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);

router.post('/life-event', getLifeEventAdvice as RequestHandler);
router.get('/couple-plan', getCoupleFinancialPlan as RequestHandler);
router.post('/invite-partner', invitePartner as RequestHandler);

export default router;
