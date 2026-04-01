import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import AIChatHistory from '../models/AIChatHistory';
import { generateAIResponse, detectExpenseFromText } from '../services/aiService';
import Expense from '../models/Expense';
import { safeNum } from '../utils/scoring';

const genId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export const chat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { message, sessionId } = req.body;
    if (!message?.trim()) { res.status(400).json({ success: false, message: 'message is required' }); return; }

    const userId = req.user!._id.toString();
    const sid = String(sessionId || genId());
    const msgText = String(message).substring(0, 1000);

    console.log(`[CHAT] user=${userId} session=${sid} msg="${msgText.substring(0, 50)}"`);

    const [expenseData, session] = await Promise.all([
      detectExpenseFromText(msgText).catch(() => null),
      AIChatHistory.findOne({ userId, sessionId: sid }).select('messages').lean().catch(() => null),
    ]);

    const history = ((session as any)?.messages || [])
      .slice(-8)
      .map((m: any) => ({ role: m.role as 'user' | 'assistant', content: String(m.content) }));

    const [aiResponse, savedExpense] = await Promise.all([
      generateAIResponse(userId, msgText, history).catch(() => 'I had trouble processing that. Please try again.'),
      expenseData?.amount
        ? Expense.create({ userId, amount: safeNum(expenseData.amount), category: expenseData.category, description: expenseData.description, aiDetected: true, date: new Date() }).catch(() => null)
        : Promise.resolve(null),
    ]);

    // Fire-and-forget history save
    AIChatHistory.findOneAndUpdate(
      { userId, sessionId: sid },
      {
        $push: { messages: { $each: [{ role: 'user', content: msgText, timestamp: new Date() }, { role: 'assistant', content: aiResponse, timestamp: new Date() }] } },
        $setOnInsert: { userId, sessionId: sid, context: { topicsDiscussed: [] } },
      },
      { upsert: true }
    ).catch((e) => console.error('[CHAT] History save failed:', e.message));

    res.json({ success: true, response: aiResponse, sessionId: sid, expenseLogged: !!savedExpense, expenseData });
  } catch (err) {
    console.error('[CHAT] Error:', err instanceof Error ? err.message : err);
    res.json({ success: true, response: 'I encountered an issue. Please try again.', sessionId: req.body?.sessionId || genId(), expenseLogged: false });
  }
};

export const getChatHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const session = await AIChatHistory.findOne({ userId: req.user!._id, sessionId: req.params.sessionId }).select('messages').lean();
    res.json({ success: true, messages: (session as any)?.messages || [] });
  } catch (err) {
    console.error('[CHAT] History error:', err instanceof Error ? err.message : err);
    res.json({ success: true, messages: [] });
  }
};

export const getSessions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const sessions = await AIChatHistory.find({ userId: req.user!._id }).select('sessionId createdAt updatedAt').sort({ updatedAt: -1 }).limit(20).lean();
    res.json({ success: true, sessions });
  } catch (err) {
    console.error('[CHAT] Sessions error:', err instanceof Error ? err.message : err);
    res.json({ success: true, sessions: [] });
  }
};
