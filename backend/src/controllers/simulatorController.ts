import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { simulateLifeDecision } from '../services/analyticsService';
import LifeSimulation from '../models/LifeSimulation';

export const simulate = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { scenario, inputs } = req.body;
    const results = await simulateLifeDecision(req.user!._id.toString(), scenario, inputs);
    const simulation = await LifeSimulation.create({ userId: req.user!._id, scenario, inputs, results });
    res.json({ success: true, simulation });
  } catch {
    res.status(500).json({ success: false, message: 'Simulation failed' });
  }
};

export const getSimulations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const simulations = await LifeSimulation.find({ userId: req.user!._id }).sort({ createdAt: -1 }).limit(10);
    res.json({ success: true, simulations });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch simulations' });
  }
};
