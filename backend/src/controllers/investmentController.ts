import { Response } from 'express';
import Investment from '../models/Investment';
import { AuthRequest } from '../middleware/auth';
import { delCache } from '../utils/cache';
import { safeNum } from '../utils/scoring';

const bustInvCache = (userId: string) => delCache(`inv:${userId}`);

export const getInvestments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const investments = await Investment.find({ userId: req.user!._id, isActive: true })
      .select('name type amount currentValue category purchaseDate xirr')
      .lean();

    let totalInvested = 0, totalCurrentValue = 0;
    const allocation: Record<string, number> = {};
    for (const inv of investments) {
      totalInvested += safeNum(inv.amount);
      totalCurrentValue += safeNum(inv.currentValue);
      allocation[inv.category] = (allocation[inv.category] || 0) + safeNum(inv.currentValue);
    }
    const totalGains = totalCurrentValue - totalInvested;
    const returnsPercent = totalInvested > 0 ? (totalGains / totalInvested) * 100 : 0;

    res.json({ success: true, investments, summary: { totalInvested, totalCurrentValue, totalGains, returnsPercent, allocation } });
  } catch (err) {
    console.error('[INV] Fetch error:', err instanceof Error ? err.message : err);
    res.json({ success: true, investments: [], summary: { totalInvested: 0, totalCurrentValue: 0, totalGains: 0, returnsPercent: 0, allocation: {} } });
  }
};

export const addInvestment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, type, amount, currentValue, category, purchaseDate } = req.body;
    if (!name || !type || !category || !purchaseDate) {
      res.status(400).json({ success: false, message: 'name, type, category, and purchaseDate are required' });
      return;
    }
    const investment = await Investment.create({
      ...req.body,
      userId: req.user!._id,
      amount: safeNum(amount),
      currentValue: safeNum(currentValue),
    });
    bustInvCache(req.user!._id.toString());
    res.status(201).json({ success: true, investment });
  } catch (err) {
    console.error('[INV] Add error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to add investment' });
  }
};

export const updateInvestment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const investment = await Investment.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!._id },
      req.body,
      { new: true, lean: true }
    );
    if (!investment) { res.status(404).json({ success: false, message: 'Not found' }); return; }
    bustInvCache(req.user!._id.toString());
    res.json({ success: true, investment });
  } catch (err) {
    console.error('[INV] Update error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to update' });
  }
};

export const deleteInvestment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Investment.findOneAndUpdate({ _id: req.params.id, userId: req.user!._id }, { isActive: false });
    bustInvCache(req.user!._id.toString());
    res.json({ success: true });
  } catch (err) {
    console.error('[INV] Delete error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to delete' });
  }
};

export const getNetWorth = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [result] = await Investment.aggregate([
      { $match: { userId: req.user!._id, isActive: true } },
      { $group: { _id: null, netWorth: { $sum: '$currentValue' }, byType: { $push: { type: '$type', value: '$currentValue' } } } },
    ]);
    const byType: Record<string, number> = {};
    (result?.byType || []).forEach((item: { type: string; value: number }) => {
      byType[item.type] = (byType[item.type] || 0) + safeNum(item.value);
    });
    res.json({ success: true, netWorth: safeNum(result?.netWorth), byType });
  } catch (err) {
    console.error('[INV] NetWorth error:', err instanceof Error ? err.message : err);
    res.json({ success: true, netWorth: 0, byType: {} });
  }
};
