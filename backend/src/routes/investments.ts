import { Router, RequestHandler } from 'express';
import { getInvestments, addInvestment, updateInvestment, deleteInvestment, getNetWorth } from '../controllers/investmentController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/', getInvestments as RequestHandler);
router.post('/', addInvestment as RequestHandler);
router.put('/:id', updateInvestment as RequestHandler);
router.delete('/:id', deleteInvestment as RequestHandler);
router.get('/networth', getNetWorth as RequestHandler);

export default router;
