import { Response } from 'express';
import User from '../models/User';
import { generateToken, AuthRequest } from '../middleware/auth';

export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) { res.status(400).json({ success: false, message: 'email, password, and name are required' }); return; }
    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) { res.status(400).json({ success: false, message: 'Email already registered' }); return; }
    const user = await User.create({ email: String(email).toLowerCase(), password, name: String(name).substring(0, 100) });
    const token = generateToken(user._id.toString());
    res.status(201).json({ success: true, token, user: { id: user._id, email: user.email, name: user.name, onboardingCompleted: user.onboardingCompleted } });
  } catch (err) {
    console.error('[AUTH] Register error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) { res.status(400).json({ success: false, message: 'email and password are required' }); return; }
    const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) { res.status(401).json({ success: false, message: 'Invalid credentials' }); return; }
    const token = generateToken(user._id.toString());
    res.json({ success: true, token, user: { id: user._id, email: user.email, name: user.name, onboardingCompleted: user.onboardingCompleted } });
  } catch (err) {
    console.error('[AUTH] Login error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
};

export const googleCallback = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const token = generateToken(req.user!._id.toString());
    res.redirect(`${process.env.FRONTEND_URL}/auth/callback?token=${token}`);
  } catch (err) {
    console.error('[AUTH] Google callback error:', err instanceof Error ? err.message : err);
    res.redirect(`${process.env.FRONTEND_URL}/login?error=oauth_failed`);
  }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    res.json({ success: true, user: req.user });
  } catch (err) {
    console.error('[AUTH] GetMe error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Failed to get user' });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const allowed = ['name', 'age', 'city', 'occupation', 'dependents', 'monthlyIncome', 'monthlyExpenses', 'riskProfile', 'financialGoals'];
    const updates: Record<string, unknown> = {};
    for (const key of allowed) { if (req.body[key] !== undefined) updates[key] = req.body[key]; }
    const user = await User.findByIdAndUpdate(req.user!._id, updates, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) {
    console.error('[AUTH] Update error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Update failed' });
  }
};

export const completeOnboarding = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { age, monthlyIncome, monthlyExpenses, city, occupation, dependents, riskProfile, financialGoals } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user!._id,
      { age, monthlyIncome, monthlyExpenses, city, occupation, dependents, riskProfile, financialGoals, onboardingCompleted: true },
      { new: true }
    );
    res.json({ success: true, user });
  } catch (err) {
    console.error('[AUTH] Onboarding error:', err instanceof Error ? err.message : err);
    res.status(500).json({ success: false, message: 'Onboarding failed' });
  }
};
