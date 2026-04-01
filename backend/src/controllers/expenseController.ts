import { Response } from 'express';
import Expense from '../models/Expense';
import { AuthRequest } from '../middleware/auth';
import { detectExpenseFromText } from '../services/aiService';
import { delCache } from '../utils/cache';
import { safeNum } from '../utils/scoring';

const bustExpenseCache = (userId: string) => delCache(`expenses:${userId}`);

export const getExpenses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { startDate, endDate, category, limit = 50, page = 1 } = req.query;
    const query: Record<string, unknown> = { userId: req.user!._id };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) (query.date as Record<string, unknown>).$gte = new Date(startDate as string);
      if (endDate) (query.date as Record<string, unknown>).$lte = new Date(endDate as string);
    }
    if (category) query.category = category;

    const lim = Math.min(safeNum(limit, 50), 100);
    const skip = (safeNum(page, 1) - 1) * lim;

    const [expenses, total] = await Promise.all([
      Expense.find(query).select('amount category description date paymentMethod aiDetected').sort({ date: -1 }).limit(lim).skip(skip).lean(),
      Expense.countDocuments(query),
    ]);

    res.json({ success: true, expenses, total, pages: Math.ceil(total / lim) });
  } catch (err) {
    console.error('[EXP] Fetch error:', err instanceof Error ? err.message : err);
    res.json({ success: true, expenses: [], total: 0, pages: 0 });
  }
};

export const addExpense = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { amount, category, description, date, paymentMethod } = req.body;
    if (!amount || !category || !description) {
      res.status(400).json({ success: false, message: 'amount, category, and description are required' });
      return;
    }
    const expense = await Expense.create({
      userId: req.user!._id,
      amount: safeNum(amount),
      category,
      description: String(description).substring(0, 200),
      date: date ? new Date(date) : new Date(),
      paymentMethod: paymentMethod || 'upi',
    });
    bustExpenseCache(req.user!._id.toString());
    res.status(201).json({ success: true, expense });
  } catch (err) {
    console.error('[EXP] Add error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to add expense' });
  }
};

export const updateExpense = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!._id },
      req.body,
      { new: true, lean: true }
    );
    if (!expense) { res.status(404).json({ success: false, message: 'Expense not found' }); return; }
    bustExpenseCache(req.user!._id.toString());
    res.json({ success: true, expense });
  } catch (err) {
    console.error('[EXP] Update error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to update expense' });
  }
};

export const deleteExpense = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
    bustExpenseCache(req.user!._id.toString());
    res.json({ success: true });
  } catch (err) {
    console.error('[EXP] Delete error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to delete expense' });
  }
};

export const getExpenseAnalytics = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { period = 'monthly' } = req.query;
    const now = new Date();
    let startDate: Date;
    if (period === 'weekly') startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    else if (period === 'yearly') startDate = new Date(now.getFullYear(), 0, 1);
    else startDate = new Date(now.getFullYear(), now.getMonth(), 1);

    const [result] = await Expense.aggregate([
      { $match: { userId: req.user!._id, date: { $gte: startDate } } },
      {
        $facet: {
          categoryBreakdown: [
            { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
            { $sort: { total: -1 } },
          ],
          dailyTrend: [
            { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, total: { $sum: '$amount' } } },
            { $sort: { _id: 1 } },
          ],
          totals: [{ $group: { _id: null, totalSpent: { $sum: '$amount' } } }],
        },
      },
    ]);

    res.json({
      success: true,
      categoryBreakdown: result?.categoryBreakdown || [],
      dailyTrend: result?.dailyTrend || [],
      totalSpent: safeNum(result?.totals?.[0]?.totalSpent),
    });
  } catch (err) {
    console.error('[EXP] Analytics error:', err instanceof Error ? err.message : err);
    res.json({ success: true, categoryBreakdown: [], dailyTrend: [], totalSpent: 0 });
  }
};

export const detectExpenseCategory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { text } = req.body;
    if (!text?.trim()) { res.status(400).json({ success: false, message: 'text is required' }); return; }
    const result = await detectExpenseFromText(String(text));
    res.json({ success: true, result });
  } catch (err) {
    console.error('[EXP] Detect error:', err instanceof Error ? err.message : err);
    res.json({ success: true, result: null });
  }
};
