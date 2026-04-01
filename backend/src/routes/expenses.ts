import { Router, RequestHandler } from 'express';
import { getExpenses, addExpense, updateExpense, deleteExpense, getExpenseAnalytics, detectExpenseCategory } from '../controllers/expenseController';
import { protect } from '../middleware/auth';

const router = Router();
router.use(protect);

router.get('/', getExpenses as RequestHandler);
router.post('/', addExpense as RequestHandler);
router.put('/:id', updateExpense as RequestHandler);
router.delete('/:id', deleteExpense as RequestHandler);
router.get('/analytics', getExpenseAnalytics as RequestHandler);
router.post('/detect', detectExpenseCategory as RequestHandler);

export default router;
