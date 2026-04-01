import { Router, RequestHandler } from 'express';
import { getFirePlan, getGoals, addGoal, updateGoal, deleteGoal } from '../controllers/fireController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/plan', getFirePlan as RequestHandler);
router.get('/goals', getGoals as RequestHandler);
router.post('/goals', addGoal as RequestHandler);
router.put('/goals/:id', updateGoal as RequestHandler);
router.delete('/goals/:id', deleteGoal as RequestHandler);

export default router;
