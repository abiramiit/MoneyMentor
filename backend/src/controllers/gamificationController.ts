import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { updateStreak } from '../services/analyticsService';
import FinancialStreak from '../models/FinancialStreak';

export const getStreak = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const streak = await updateStreak(req.user!._id.toString());
    res.json({ success: true, streak });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to get streak' });
  }
};

export const logNoSpendDay = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const streak = await FinancialStreak.findOneAndUpdate(
      { userId: req.user!._id },
      { $inc: { noSpendDays: 1, totalNoSpendDays: 1, xpPoints: 50 }, lastActivityDate: new Date() },
      { upsert: true, new: true }
    );
    res.json({ success: true, streak, xpEarned: 50 });
  } catch {
    res.status(500).json({ success: false });
  }
};
