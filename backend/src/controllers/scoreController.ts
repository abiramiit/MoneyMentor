import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import FinancialScore from '../models/FinancialScore';
import Investment from '../models/Investment';
import Expense from '../models/Expense';
import User from '../models/User';
import { delCache, getCache, setCache } from '../utils/cache';
import { calcScore, safeNum } from '../utils/scoring';

export const getHealthScore = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id.toString();
    console.log(`[SCORE] Calculating for user: ${userId}`);

    delCache(`score:${userId}`);

    const [user, investments, expenses] = await Promise.all([
      User.findById(userId).select('monthlyIncome').lean(),
      Investment.find({ userId: req.user!._id, isActive: true }).select('currentValue type category').lean(),
      Expense.find({ userId: req.user!._id, date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }).select('amount category').lean(),
    ]);

    const u = user as any;
    const totalInvested = investments.reduce((s: number, i: any) => s + safeNum(i.currentValue), 0);
    const liquidAssets = investments.filter((i: any) => ['fd', 'bonds', 'other'].includes(i.type)).reduce((s: number, i: any) => s + safeNum(i.currentValue), 0);
    const emiExpenses = expenses.filter((e: any) => e.category === 'EMIs').reduce((s: number, e: any) => s + safeNum(e.amount), 0);
    const monthlyExpenses = expenses.reduce((s: number, e: any) => s + safeNum(e.amount), 0);
    const categories = [...new Set(investments.map((i: any) => i.category))];
    const hasTaxSaving = investments.some((i: any) => ['ppf', 'nps'].includes(i.type));
    const hasInsurance = investments.some((i: any) => i.type === 'other');

    const scoreData = calcScore({
      monthlyIncome: u?.monthlyIncome,
      monthlyExpenses,
      totalInvested,
      liquidAssets,
      emiExpenses,
      investmentCategories: categories,
      hasTaxSavingInvestments: hasTaxSaving,
      hasInsurance,
    });

    setCache(`score:${userId}`, scoreData, 300);

    // Fire-and-forget DB write
    FinancialScore.findOneAndUpdate(
      { userId: req.user!._id },
      {
        userId: req.user!._id,
        overallScore: scoreData.overallScore,
        emergencyFundScore: scoreData.scores.emergencyFund,
        insuranceScore: scoreData.scores.insurance,
        debtHealthScore: scoreData.scores.debtHealth,
        investmentDiversificationScore: scoreData.scores.investmentDiversification,
        taxEfficiencyScore: scoreData.scores.taxEfficiency,
        retirementReadinessScore: scoreData.scores.retirementReadiness,
        suggestions: scoreData.suggestions,
        calculatedAt: new Date(),
      },
      { upsert: true }
    ).catch((e) => console.error('[SCORE] DB write failed:', e.message));

    res.json({ success: true, score: { ...scoreData, userId } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[SCORE] Error:', msg);
    // Return safe fallback score — never crash
    res.json({
      success: true,
      score: {
        overallScore: 0,
        scores: { emergencyFund: 0, insurance: 0, debtHealth: 0, investmentDiversification: 0, taxEfficiency: 0, retirementReadiness: 0 },
        suggestions: ['Add your income and expenses in Settings to get your health score', 'Add investments to improve your score'],
        userId: req.user?._id?.toString(),
      },
    });
  }
};
