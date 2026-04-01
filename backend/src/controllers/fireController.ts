import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { generateFirePlan } from '../services/aiService';
import Goal from '../models/Goal';
import { safeNum } from '../utils/scoring';

export const getFirePlan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const plan = await generateFirePlan(req.user!._id.toString());
    res.json({ success: true, plan });
  } catch (err) {
    console.error('[FIRE] Plan error:', err instanceof Error ? err.message : err);
    res.json({
      success: true,
      plan: {
        retirementCorpus: 0, currentPortfolio: 0, requiredSIP: 0,
        yearsToRetirement: 30, monthlySavings: 0, milestones: [],
        aiAdvice: 'Update your income and expenses in Settings to generate your FIRE plan.',
        assetAllocation: { equity: 65, debt: 25, gold: 10 },
      },
    });
  }
};

export const getGoals = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const goals = await Goal.find({ userId: req.user!._id }).lean();
    res.json({ success: true, goals });
  } catch (err) {
    console.error('[GOALS] Fetch error:', err instanceof Error ? err.message : err);
    res.json({ success: true, goals: [] });
  }
};

export const addGoal = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, type, targetAmount, currentAmount, targetDate, priority } = req.body;
    if (!title || !type || !targetDate) {
      res.status(400).json({ success: false, message: 'title, type, and targetDate are required' });
      return;
    }
    const goal = await Goal.create({
      userId: req.user!._id,
      title: String(title).substring(0, 100),
      type,
      targetAmount: safeNum(targetAmount),
      currentAmount: safeNum(currentAmount),
      targetDate: new Date(targetDate),
      priority: priority || 'medium',
    });
    res.status(201).json({ success: true, goal });
  } catch (err) {
    console.error('[GOALS] Add error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to add goal' });
  }
};

export const updateGoal = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!._id },
      req.body,
      { new: true, lean: true }
    );
    if (!goal) { res.status(404).json({ success: false, message: 'Goal not found' }); return; }
    res.json({ success: true, goal });
  } catch (err) {
    console.error('[GOALS] Update error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to update goal' });
  }
};

export const deleteGoal = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Goal.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
    res.json({ success: true });
  } catch (err) {
    console.error('[GOALS] Delete error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to delete goal' });
  }
};
