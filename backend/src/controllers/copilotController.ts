import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import AIInsight from '../models/AIInsight';
import RiskAlert from '../models/RiskAlert';
import { analyzeSpendingBehaviour, runRiskAlertEngine, calculateAutoSavings, getBenchmarkData, generateMonthlyReport } from '../services/analyticsService';

export const getCopilotInsights = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id.toString();
    await analyzeSpendingBehaviour(userId);
    await runRiskAlertEngine(userId);
    const insights = await AIInsight.find({ userId: req.user!._id, isRead: false })
      .sort({ createdAt: -1 }).limit(10);
    const alerts = await RiskAlert.find({ userId: req.user!._id, isResolved: false })
      .sort({ createdAt: -1 }).limit(5);
    res.json({ success: true, insights, alerts });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to get copilot insights' });
  }
};

export const markInsightRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await AIInsight.findOneAndUpdate({ _id: req.params.id, userId: req.user!._id }, { isRead: true });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false });
  }
};

export const getRiskAlerts = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id.toString();
    await runRiskAlertEngine(userId);
    const alerts = await RiskAlert.find({ userId: req.user!._id, isResolved: false }).sort({ createdAt: -1 });
    res.json({ success: true, alerts });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to get risk alerts' });
  }
};

export const resolveAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await RiskAlert.findOneAndUpdate({ _id: req.params.id, userId: req.user!._id }, { isResolved: true, resolvedAt: new Date() });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false });
  }
};

export const getAutoSavings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = await calculateAutoSavings(req.user!._id.toString());
    res.json({ success: true, ...data });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to calculate auto savings' });
  }
};

export const getBenchmark = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = await getBenchmarkData(req.user!._id.toString());
    res.json({ success: true, ...data });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to get benchmark data' });
  }
};

export const getMonthlyReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const report = await generateMonthlyReport(req.user!._id.toString());
    res.json({ success: true, report });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to generate report' });
  }
};
