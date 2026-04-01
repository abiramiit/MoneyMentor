import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import AutopilotSettings from '../models/AutopilotSettings';
import { generateMonthlyReport } from '../services/analyticsService';

export const getAutopilot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    let settings = await AutopilotSettings.findOne({ userId: req.user!._id });
    if (!settings) {
      settings = await AutopilotSettings.create({
        userId: req.user!._id,
        savingRules: [
          { name: 'Round-off Savings', type: 'roundoff', value: 100, isActive: true },
          { name: '10% Income Rule', type: 'percentage', value: 10, isActive: false },
        ],
      });
    }
    res.json({ success: true, settings });
  } catch {
    res.status(500).json({ success: false });
  }
};

export const updateAutopilot = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const settings = await AutopilotSettings.findOneAndUpdate(
      { userId: req.user!._id },
      { ...req.body },
      { upsert: true, new: true }
    );
    res.json({ success: true, settings });
  } catch {
    res.status(500).json({ success: false });
  }
};

export const generateReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const report = await generateMonthlyReport(req.user!._id.toString());
    const month = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    await AutopilotSettings.findOneAndUpdate(
      { userId: req.user!._id },
      { lastReportDate: new Date(), monthlyReport: { month, summary: report, actions: [], generatedAt: new Date() } },
      { upsert: true }
    );
    res.json({ success: true, report, month });
  } catch {
    res.status(500).json({ success: false, message: 'Report generation failed' });
  }
};
