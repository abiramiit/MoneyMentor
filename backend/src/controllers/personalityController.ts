import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { analyzeSpendingPersonality } from '../services/analyticsService';
import SpendingPersonality from '../models/SpendingPersonality';

export const getPersonality = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id.toString();
    const result = await analyzeSpendingPersonality(userId);
    const personality = await SpendingPersonality.findOneAndUpdate(
      { userId: req.user!._id },
      { userId: req.user!._id, ...result, analyzedAt: new Date() },
      { upsert: true, new: true }
    );
    res.json({ success: true, personality });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to analyze personality' });
  }
};
