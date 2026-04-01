import { Router, RequestHandler } from 'express';
import { getCopilotInsights, markInsightRead, getRiskAlerts, resolveAlert, getAutoSavings, getBenchmark, getMonthlyReport } from '../controllers/copilotController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/insights', getCopilotInsights as RequestHandler);
router.patch('/insights/:id/read', markInsightRead as RequestHandler);
router.get('/alerts', getRiskAlerts as RequestHandler);
router.patch('/alerts/:id/resolve', resolveAlert as RequestHandler);
router.get('/auto-savings', getAutoSavings as RequestHandler);
router.get('/benchmark', getBenchmark as RequestHandler);
router.get('/monthly-report', getMonthlyReport as RequestHandler);

export default router;
